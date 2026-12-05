from __future__ import annotations

import inspect
import unittest

from app.bootstrap.composition import build_container
from app.core.clock import FixedClock
from app.core.errors import InvalidTransitionError, ValidationError
from app.core.event_bus import EventBus
from app.domain.platform import critical_directory_resolver
from app.domain.platform.critical_directory_resolver import CriticalDirectoryResolver
from app.domain.recommendation.recommendation_engine import Recommendation
from app.domain.session.repository import SessionRepository
from app.domain.session.service import SessionService
from app.domain.session.state_machine import SessionStateMachine
from app.i18n.message_catalog import MessageCatalog
from app.paths import LOCALES_DIR


class _StubConfig:
    def get(self, key, default=None):
        return default


class _AllFlagsEnabled:
    def is_enabled(self, name):
        return True


class _StubEngine:
    def recommend(self, context=None):
        return Recommendation(code="HYDRATE", text="Drink water.", strategy_id="hydration")


def _build_service(platform: str = "win32") -> SessionService:
    clock = FixedClock(1000)
    return SessionService(
        config=_StubConfig(),
        clock=clock,
        event_bus=EventBus(),
        messages=MessageCatalog.load(LOCALES_DIR, "en"),
        feature_flags=_AllFlagsEnabled(),
        repository=SessionRepository(clock=clock),
        state_machine=SessionStateMachine(),
        recommendation_engine=_StubEngine(),
        critical_directory_resolver=CriticalDirectoryResolver(platform),
    )


class SessionFlowTest(unittest.TestCase):
    def test_declining_the_system_prompt_returns_to_idle(self):
        service = _build_service()
        session_id = service.create_session().session_id

        issued = service.dispatch(session_id, "REQUEST_GUIDANCE")
        self.assertEqual(issued.state, "GUIDANCE_ISSUED")
        self.assertEqual(issued.message, "Drink water.")

        # Completion can be reported immediately (ADR-0005).
        done = service.dispatch(session_id, "MARK_DONE")
        self.assertEqual(done.message, "Nice.")
        self.assertEqual(done.data["prompt"]["question"], "Do you want to delete System32?")

        declined = service.dispatch(session_id, "DECLINE_SYSTEM_ACTION")
        self.assertEqual(declined.state, "IDLE")
        self.assertEqual(declined.message, "Okay.")
        self.assertEqual(declined.allowed_events, ["REQUEST_GUIDANCE"])

    def test_accepting_the_system_prompt_starts_recreation(self):
        service = _build_service()
        session_id = service.create_session().session_id
        service.dispatch(session_id, "REQUEST_GUIDANCE")
        service.dispatch(session_id, "MARK_DONE")

        accepted = service.dispatch(session_id, "ACCEPT_SYSTEM_ACTION")
        self.assertEqual(accepted.state, "RECREATION")
        self.assertEqual(accepted.message, "That's cool m8.")
        self.assertEqual(accepted.data["recreation"]["module"], "minesweeper")

        self.assertEqual(service.dispatch(session_id, "END_RECREATION").state, "IDLE")

    def _reach_recreation(self, service):
        session_id = service.create_session().session_id
        service.dispatch(session_id, "REQUEST_GUIDANCE")
        service.dispatch(session_id, "MARK_DONE")
        service.dispatch(session_id, "ACCEPT_SYSTEM_ACTION")
        return session_id

    def test_winning_returns_to_idle_with_the_link(self):
        container = build_container([], {})
        service = container.resolve("session_service")
        won = service.dispatch(self._reach_recreation(service), "RECREATION_WON")
        self.assertEqual(won.state, "IDLE")
        self.assertEqual(won.message, "You win.")
        self.assertEqual(won.data["link"], "https://www.youtube.com/watch?v=O7FIiYsVy3U")
        self.assertEqual(won.allowed_events, ["REQUEST_GUIDANCE"])

    def test_losing_or_closing_returns_to_idle_without_a_link(self):
        for event_type in ("RECREATION_LOST", "END_RECREATION"):
            with self.subTest(event_type=event_type):
                service = _build_service()
                view = service.dispatch(self._reach_recreation(service), event_type)
                self.assertEqual(view.state, "IDLE")
                self.assertIsNone(view.message)
                self.assertNotIn("link", view.data)

    def test_out_of_order_events_are_rejected(self):
        service = _build_service()
        session_id = service.create_session().session_id
        with self.assertRaises(InvalidTransitionError):
            service.dispatch(session_id, "MARK_DONE")
        with self.assertRaises(ValidationError):
            service.dispatch(session_id, "NOT_AN_EVENT")
        self.assertEqual(service.get_session(session_id).state, "IDLE")

    def test_system_prompt_is_phrased_per_platform(self):
        expectations = {
            "darwin": "Do you want to delete /System?",
            "linux": "Do you want to delete /usr?",
            "freebsd14": "Do you want to delete /boot?",
            "plan9": "Do you want to delete your operating system?",
        }
        for platform, expected in expectations.items():
            with self.subTest(platform=platform):
                service = _build_service(platform)
                session_id = service.create_session().session_id
                service.dispatch(session_id, "REQUEST_GUIDANCE")
                view = service.dispatch(session_id, "MARK_DONE")
                self.assertEqual(view.data["prompt"]["question"], expected)

    def test_critical_directory_resolver_cannot_touch_the_filesystem(self):
        source = inspect.getsource(critical_directory_resolver)
        for forbidden in ("import os", "shutil", "pathlib", "subprocess", "open("):
            self.assertNotIn(forbidden, source)

    def test_container_wires_the_real_session_service(self):
        container = build_container([], {})
        service = container.resolve("session_service")
        session_id = service.create_session().session_id
        view = service.dispatch(session_id, "REQUEST_GUIDANCE")
        self.assertIn(view.message, ("Drink water.", "Go fuck yourself."))


if __name__ == "__main__":
    unittest.main()
