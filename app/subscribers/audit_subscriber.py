"""Writes every domain event to the log at debug level.

This is the only consumer of the event bus at the moment. The bus exists so
that future consumers (metrics, persistence) can be added without touching
the domain layer.
"""

from __future__ import annotations


class AuditSubscriber:
    def __init__(self, *, event_bus, logger, feature_flags) -> None:
        self._event_bus = event_bus
        self._logger = logger.getChild("audit")
        self._feature_flags = feature_flags
        self._unsubscribe = None

    def attach(self) -> None:
        if self._unsubscribe or not self._feature_flags.is_enabled("auditTrail"):
            return
        self._unsubscribe = self._event_bus.subscribe("*", self._on_event)

    def detach(self) -> None:
        if self._unsubscribe:
            self._unsubscribe()
            self._unsubscribe = None

    def _on_event(self, event) -> None:
        self._logger.debug("%s %s", event.topic, event.payload)
