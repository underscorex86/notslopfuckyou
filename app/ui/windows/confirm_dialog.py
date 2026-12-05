"""Modal Yes/No dialog.

The dialog cannot be dismissed any other way. Closing via the title bar or
Escape was removed on purpose: both mapped ambiguously onto "No" and the
flow requires an explicit answer.
"""

from __future__ import annotations

import tkinter as tk
from typing import Callable, Tuple

from app.ui import theme
from app.ui.widgets.bevel_button import BevelButton
from app.ui.widgets.dialog_icon import DialogIcon
from app.ui.widgets.window_chrome import WindowChrome


class ConfirmDialog:
    def __init__(
        self,
        root,
        *,
        title: str,
        question: str,
        yes_label: str,
        no_label: str,
        fonts,
        native_chrome: bool,
        position: Tuple[int, int],
        on_answer: Callable[[bool], None],
    ) -> None:
        self._on_answer = on_answer
        self._top = tk.Toplevel(root)
        self._top.withdraw()

        chrome = WindowChrome(
            self._top, title=title, fonts=fonts, native=native_chrome, closable=False
        )
        body = chrome.body

        message_row = tk.Frame(body, bg=theme.SURFACE)
        message_row.pack(fill="x", padx=14, pady=(14, 10))
        DialogIcon(message_row, kind=DialogIcon.QUESTION, fonts=fonts).pack(
            side="left", padx=(0, 12)
        )
        tk.Label(
            message_row,
            text=question,
            font=fonts.message,
            bg=theme.SURFACE,
            fg=theme.TEXT,
            anchor="w",
            justify="left",
            wraplength=300,
        ).pack(side="left", padx=(0, 10))

        button_row = tk.Frame(body, bg=theme.SURFACE)
        button_row.pack(pady=(0, 12))
        BevelButton(
            button_row,
            text=yes_label,
            font=fonts.body,
            command=lambda: self._finish(True),
            default=True,
        ).pack(side="left", padx=4)
        BevelButton(
            button_row,
            text=no_label,
            font=fonts.body,
            command=lambda: self._finish(False),
        ).pack(side="left", padx=4)

        chrome.move_to(*position)
        self._top.transient(root)
        self._top.deiconify()
        self._top.lift()
        self._top.focus_force()
        try:
            # A grab can only be taken once the window is actually on screen.
            self._top.wait_visibility()
            self._top.grab_set()
        except tk.TclError:
            pass

    def _finish(self, answer: bool) -> None:
        try:
            self._top.grab_release()
        except tk.TclError:
            pass
        self._top.destroy()
        self._on_answer(answer)
