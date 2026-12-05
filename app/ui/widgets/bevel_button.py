"""Push button with a classic bevel.

Built on a Label rather than tk.Button because tk.Button is rendered by the
operating system on some platforms and ignores our colours and relief there.
"""

from __future__ import annotations

import tkinter as tk
from typing import Callable, Optional

from app.ui import theme


class BevelButton(tk.Label):
    def __init__(
        self,
        master,
        *,
        text: str,
        font,
        command: Optional[Callable[[], None]] = None,
        enabled: bool = True,
        default: bool = False,
        compact: bool = False,
        min_chars: int = 10,
    ) -> None:
        super().__init__(
            master,
            text=text,
            font=font,
            bg=theme.SURFACE,
            fg=theme.TEXT if enabled else theme.TEXT_DISABLED,
            relief="raised",
            bd=2,
            padx=0 if compact else 8,
            pady=0 if compact else 2,
            # The default button carries an extra dark outline.
            highlightthickness=1 if default else 0,
            highlightbackground=theme.DARK,
        )
        if not compact:
            self.configure(width=max(min_chars, len(text) + 2))

        self._command = command
        self._enabled = enabled
        self._armed = False

        self.bind("<ButtonPress-1>", self._on_press)
        self.bind("<ButtonRelease-1>", self._on_release)

    def set_enabled(self, enabled: bool) -> None:
        self._enabled = enabled
        self.configure(fg=theme.TEXT if enabled else theme.TEXT_DISABLED)

    def _on_press(self, _event) -> None:
        if not self._enabled:
            return
        self._armed = True
        self.configure(relief="sunken")

    def _on_release(self, event) -> None:
        if not self._armed:
            return
        self._armed = False
        self.configure(relief="raised")

        inside = 0 <= event.x < self.winfo_width() and 0 <= event.y < self.winfo_height()
        # The command may destroy this widget, so it must be the last thing
        # this handler does.
        if inside and self._command is not None:
            self._command()
