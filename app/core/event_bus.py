"""In-process publish/subscribe bus for domain events.

Handlers are invoked synchronously and in registration order. A failing
handler must never break the publisher, so errors are isolated per handler.

Supports a single trailing wildcard, e.g. ``session.*`` or ``*``.
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field
from typing import Any, Callable, Dict, List


@dataclass(frozen=True)
class DomainEvent:
    topic: str
    payload: Dict[str, Any] = field(default_factory=dict)
    occurred_at: float = field(default_factory=time.time)


Handler = Callable[[DomainEvent], None]


class EventBus:
    def __init__(self) -> None:
        self._handlers: Dict[str, List[Handler]] = {}

    def subscribe(self, topic: str, handler: Handler) -> Callable[[], None]:
        self._handlers.setdefault(topic, []).append(handler)

        def unsubscribe() -> None:
            if handler in self._handlers.get(topic, []):
                self._handlers[topic].remove(handler)

        return unsubscribe

    def publish(self, topic: str, payload: Dict[str, Any] = None) -> DomainEvent:
        event = DomainEvent(topic=topic, payload=dict(payload or {}))
        for pattern, handlers in list(self._handlers.items()):
            if not _matches(pattern, topic):
                continue
            for handler in list(handlers):
                try:
                    handler(event)
                except Exception:  # noqa: BLE001 - intentionally isolated, see module docstring
                    pass
        return event


def _matches(pattern: str, topic: str) -> bool:
    if pattern in ("*", topic):
        return True
    if pattern.endswith(".*"):
        return topic.startswith(pattern[:-1])
    return False
