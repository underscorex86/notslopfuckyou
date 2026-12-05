"""Named one-shot timers on top of Tk's ``after``.

Every delayed step in the flow goes through here so that a state change can
cancel all pending follow-ups in one call. Stray timers firing against a
stale state were the single most common bug during the 0.8.x series.
"""

from __future__ import annotations

from typing import Callable, Dict


class TimerRegistry:
    def __init__(self, widget) -> None:
        self._widget = widget
        self._timers: Dict[str, str] = {}

    def set(self, name: str, callback: Callable[[], None], delay_ms: int) -> None:
        self.cancel(name)

        def fire() -> None:
            self._timers.pop(name, None)
            callback()

        self._timers[name] = self._widget.after(int(delay_ms), fire)

    def cancel(self, name: str) -> None:
        handle = self._timers.pop(name, None)
        if handle is not None:
            self._widget.after_cancel(handle)

    def cancel_all(self) -> None:
        for name in list(self._timers):
            self.cancel(name)
