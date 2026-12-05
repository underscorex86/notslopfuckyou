"""Application service orchestrating a session through the interaction flow.

The service is the single source of truth for session state. The user
interface renders whatever view this service returns and never decides
transitions on its own. Earlier versions kept the flow in the interface layer
and it drifted out of sync more than once (see ADR-0001).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Callable, Dict, List, Optional, Tuple

from app.core.errors import InvalidTransitionError, SessionNotFoundError, ValidationError
from app.domain.session.constants import SessionEvent
from app.domain.session.repository import Session


@dataclass(frozen=True)
class SessionView:
    session_id: str
    state: str
    message: Optional[str]
    data: Dict[str, Any] = field(default_factory=dict)
    allowed_events: List[str] = field(default_factory=list)


Outcome = Tuple[Optional[str], Dict[str, Any]]


class SessionService:
    def __init__(
        self,
        *,
        config,
        clock,
        event_bus,
        messages,
        feature_flags,
        repository,
        state_machine,
        recommendation_engine,
        critical_directory_resolver,
    ) -> None:
        self._config = config
        self._clock = clock
        self._event_bus = event_bus
        self._messages = messages
        self._feature_flags = feature_flags
        self._repository = repository
        self._state_machine = state_machine
        self._recommendation_engine = recommendation_engine
        self._critical_directory_resolver = critical_directory_resolver

        self._effects: Dict[str, Callable[[Session], Outcome]] = {
            SessionEvent.REQUEST_GUIDANCE: self._on_request_guidance,
            SessionEvent.MARK_DONE: self._on_mark_done,
            SessionEvent.DECLINE_SYSTEM_ACTION: self._on_decline,
            SessionEvent.ACCEPT_SYSTEM_ACTION: self._on_accept,
            SessionEvent.END_RECREATION: lambda session: (None, {}),
            SessionEvent.RECREATION_LOST: lambda session: (None, {}),
            SessionEvent.RECREATION_WON: self._on_recreation_won,
        }

    def create_session(self) -> SessionView:
        session = self._repository.create(self._state_machine.initial_state)
        self._event_bus.publish("session.created", {"sessionId": session.id})
        return self._to_view(session, (None, {}))

    def get_session(self, session_id: str) -> SessionView:
        return self._to_view(self._require(session_id), (None, {}))

    def dispatch(self, session_id: str, event_type: str) -> SessionView:
        if not isinstance(event_type, str) or not self._state_machine.is_known_event(event_type):
            raise ValidationError("Unknown or missing event type", {"eventType": event_type})

        session = self._require(session_id)
        previous_state = session.state

        # Resolve the target first so an illegal event fails before any side
        # effect runs.
        next_state = self._state_machine.next(previous_state, event_type)
        outcome = self._effects[event_type](session)

        session.state = next_state
        session.history.append(
            {
                "eventType": event_type,
                "from": previous_state,
                "to": next_state,
                "at": self._clock.now_ms(),
            }
        )
        self._repository.save(session)

        self._event_bus.publish(
            "session.transitioned",
            {
                "sessionId": session.id,
                "eventType": event_type,
                "from": previous_state,
                "to": next_state,
            },
        )
        return self._to_view(session, outcome)

    # --- effects ------------------------------------------------------------

    def _on_request_guidance(self, session: Session) -> Outcome:
        recommendation = self._recommendation_engine.recommend({"session_id": session.id})
        session.last_recommendation = recommendation
        return recommendation.text, {"recommendation": {"code": recommendation.code}}

    def _on_mark_done(self, session: Session) -> Outcome:
        if not self._feature_flags.is_enabled("systemDirectoryPrompt"):
            # Without the prompt there is nothing to await; this configuration
            # is not supported yet and is rejected rather than silently skipped.
            raise InvalidTransitionError(session.state, SessionEvent.MARK_DONE)

        directory = self._critical_directory_resolver.resolve()
        return (
            self._messages.format("completion.acknowledged"),
            {
                "prompt": {
                    "question": self._messages.format(
                        "systemPrompt.question", target=directory.label
                    ),
                    "target": directory.label,
                    "platform": directory.platform,
                },
                "promptDelayMs": self._config.get("ui.acknowledgementDelayMs", 1500),
            },
        )

    def _on_decline(self, session: Session) -> Outcome:
        return self._messages.format("systemPrompt.declined"), {}

    def _on_accept(self, session: Session) -> Outcome:
        # Accepting performs no system action of any kind. The session simply
        # proceeds to the recreation module.
        return (
            self._messages.format("systemPrompt.accepted"),
            {
                "recreation": {
                    "enabled": self._feature_flags.is_enabled("recreationModule"),
                    "module": self._config.get("recreation.module", "minesweeper"),
                    "rows": self._config.get("recreation.rows", 9),
                    "cols": self._config.get("recreation.cols", 9),
                    "mines": self._config.get("recreation.mines", 10),
                    "launchDelayMs": self._config.get("ui.recreationLaunchDelayMs", 1800),
                    "resultDelayMs": self._config.get("recreation.resultDelayMs", 1500),
                }
            },
        )

    def _on_recreation_won(self, session: Session) -> Outcome:
        # The link is passed through as plain text. It is not fetched,
        # resolved or validated here or anywhere else.
        return (
            self._messages.format("recreation.won"),
            {"link": self._config.get("recreation.winUrl")},
        )

    # --- helpers ------------------------------------------------------------

    def _require(self, session_id: str) -> Session:
        session = self._repository.find_by_id(session_id)
        if session is None:
            raise SessionNotFoundError(session_id)
        return session

    def _to_view(self, session: Session, outcome: Outcome) -> SessionView:
        message, data = outcome
        return SessionView(
            session_id=session.id,
            state=session.state,
            message=message,
            data=data,
            allowed_events=self._state_machine.allowed_events(session.state),
        )
