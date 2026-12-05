"""Composition root.

Every service in the application is wired here and nowhere else. If you find
yourself constructing a service outside this file, please stop and read
ARCHITECTURE.md first.
"""

from __future__ import annotations

from typing import Dict, List, Optional

from app.bootstrap.container import Container
from app.config.config_loader import ConfigLoader
from app.config.feature_flags import FeatureFlagService
from app.core.clock import Clock
from app.core.event_bus import EventBus
from app.core.logger import create_logger
from app.domain.platform.critical_directory_resolver import CriticalDirectoryResolver
from app.domain.recommendation.randomness_provider import RandomnessProvider
from app.domain.recommendation.recommendation_engine import RecommendationEngine
from app.domain.recommendation.strategies.hydration_strategy import HydrationStrategy
from app.domain.recommendation.strategies.self_directed_strategy import SelfDirectedStrategy
from app.domain.recommendation.strategy_registry import StrategyRegistry
from app.domain.session.repository import SessionRepository
from app.domain.session.service import SessionService
from app.domain.session.state_machine import SessionStateMachine
from app.i18n.message_catalog import MessageCatalog
from app.paths import CONFIG_DIR, LOCALES_DIR
from app.subscribers.audit_subscriber import AuditSubscriber


def build_container(
    argv: Optional[List[str]] = None,
    env: Optional[Dict[str, str]] = None,
) -> Container:
    c = Container()

    # --- infrastructure ----------------------------------------------------
    c.register("config", lambda k: ConfigLoader.load(CONFIG_DIR, argv or [], env or {}))
    c.register("feature_flags", lambda k: FeatureFlagService.load(CONFIG_DIR))
    c.register("logger", lambda k: create_logger(k.resolve("config").get("logging.level", "info")))
    c.register("event_bus", lambda k: EventBus())
    c.register("clock", lambda k: Clock())
    c.register(
        "messages",
        lambda k: MessageCatalog.load(LOCALES_DIR, k.resolve("config").get("locale", "en")),
    )
    c.register(
        "audit_subscriber",
        lambda k: AuditSubscriber(
            event_bus=k.resolve("event_bus"),
            logger=k.resolve("logger"),
            feature_flags=k.resolve("feature_flags"),
        ),
    )

    # --- domain: recommendation --------------------------------------------
    c.register("randomness", lambda k: RandomnessProvider())
    c.register("strategy_registry", _build_strategy_registry)
    c.register(
        "recommendation_engine",
        lambda k: RecommendationEngine(
            strategy_registry=k.resolve("strategy_registry"),
            randomness=k.resolve("randomness"),
            event_bus=k.resolve("event_bus"),
            logger=k.resolve("logger"),
        ),
    )

    # --- domain: platform / session ----------------------------------------
    c.register("critical_directory_resolver", lambda k: CriticalDirectoryResolver())
    c.register("session_repository", lambda k: SessionRepository(clock=k.resolve("clock")))
    c.register("session_state_machine", lambda k: SessionStateMachine())
    c.register(
        "session_service",
        lambda k: SessionService(
            config=k.resolve("config"),
            clock=k.resolve("clock"),
            event_bus=k.resolve("event_bus"),
            messages=k.resolve("messages"),
            feature_flags=k.resolve("feature_flags"),
            repository=k.resolve("session_repository"),
            state_machine=k.resolve("session_state_machine"),
            recommendation_engine=k.resolve("recommendation_engine"),
            critical_directory_resolver=k.resolve("critical_directory_resolver"),
        ),
    )

    # --- presentation --------------------------------------------------------
    c.register("desktop_application", _build_desktop_application)

    return c


def _build_strategy_registry(k: Container) -> StrategyRegistry:
    config = k.resolve("config")
    messages = k.resolve("messages")
    registry = StrategyRegistry()
    registry.register(
        HydrationStrategy(messages, **config.get("guidance.strategies.hydration", {}))
    )
    registry.register(
        SelfDirectedStrategy(messages, **config.get("guidance.strategies.selfDirected", {}))
    )
    return registry


def _build_desktop_application(k: Container):
    # Imported lazily so the domain can be wired and tested on machines
    # without a display or without tkinter installed.
    from app.ui.desktop_application import DesktopApplication

    return DesktopApplication(
        config=k.resolve("config"),
        logger=k.resolve("logger"),
        messages=k.resolve("messages"),
        session_service=k.resolve("session_service"),
    )
