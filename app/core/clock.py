"""Time source abstraction.

Injected instead of calling ``time`` directly so that anything time-related
can be tested without real waiting.
"""

from __future__ import annotations

import time


class Clock:
    def now_ms(self) -> int:
        return int(time.time() * 1000)


class FixedClock(Clock):
    """Test double."""

    def __init__(self, start_ms: int = 0) -> None:
        self._now = start_ms

    def now_ms(self) -> int:
        return self._now

    def advance(self, ms: int) -> None:
        self._now += ms
