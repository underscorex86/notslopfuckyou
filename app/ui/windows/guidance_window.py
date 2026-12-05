"""The primary application window.

Purely presentational: it renders the view model it is given and reports
button presses through the callbacks in that view model.
"""

from __future__ import annotations

import tkinter as tk
from typing import Callable, Optional, Sequence, Tuple

from app.ui import theme
from app.ui.widgets.bevel_button import BevelButton
from app.ui.widgets.dialog_icon import DialogIcon
from app.ui.widgets.window_chrome import WindowChrome

ButtonSpec = Tuple[str, Callable[[], None]]


class GuidanceWindow:
    def __init__(self, root, *, title: str, fonts, native_chrome: bool, on_close) -> None:
        self.root = root
        self._fonts = fonts
        self.chrome = WindowChrome(
            root,
            title=title,
            fonts=fonts,
            native=native_chrome,
            closable=True,
            on_close=on_close,
        )
        body = self.chrome.body

        # Rows have fixed sizes so the window never resizes between states.
        message_row = tk.Frame(
            body,
            bg=theme.SURFACE,
            width=theme.CONTENT_WIDTH,
            height=theme.MESSAGE_ROW_HEIGHT,
        )
        message_row.pack_propagate(False)
        message_row.pack(fill="x")

        DialogIcon(message_row, kind=DialogIcon.INFO, fonts=fonts).pack(
            side="left", padx=(14, 12)
        )
        text_column = tk.Frame(message_row, bg=theme.SURFACE)
        text_column.pack(side="left", fill="x", expand=True)
        self._message = tk.Label(
            text_column,
            font=fonts.message,
            bg=theme.SURFACE,
            fg=theme.TEXT,
            anchor="w",
            justify="left",
            wraplength=theme.CONTENT_WIDTH - 80,
        )
        self._message.pack(fill="x")
        # Shown as the bare address, deliberately unstyled.
        self._link = tk.Label(
            text_column,
            font=fonts.body,
            bg=theme.SURFACE,
            fg=theme.TEXT,
            anchor="w",
            cursor="hand2",
        )
        self._link.bind("<ButtonRelease-1>", self._on_link_clicked)
        self._link_target = None
        self._on_link = None

        self._button_row = tk.Frame(
            body,
            bg=theme.SURFACE,
            width=theme.CONTENT_WIDTH,
            height=theme.BUTTON_ROW_HEIGHT,
        )
        self._button_row.pack_propagate(False)
        self._button_row.pack(fill="x")
        self._button_holder = None

        status_row = tk.Frame(body, bg=theme.SURFACE)
        status_row.pack(fill="x", pady=(2, 0))
        self._status = tk.Label(
            status_row,
            font=fonts.body,
            bg=theme.SURFACE,
            fg=theme.TEXT,
            anchor="w",
            relief="sunken",
            bd=1,
            padx=3,
        )
        self._status.pack(side="left", fill="x", expand=True)

    def update(
        self,
        *,
        message: str,
        status: str,
        buttons: Sequence[ButtonSpec] = (),
        link: Optional[str] = None,
        on_link: Optional[Callable[[str], None]] = None,
    ) -> None:
        self._message.configure(text=message)
        self._status.configure(text=status)

        self._link_target = link
        self._on_link = on_link
        if link:
            self._link.configure(text=link)
            self._link.pack(fill="x")
        else:
            self._link.pack_forget()

        # Destroying the holder destroys the buttons inside it.
        if self._button_holder is not None:
            self._button_holder.destroy()

        self._button_holder = tk.Frame(self._button_row, bg=theme.SURFACE)
        self._button_holder.place(relx=0.5, rely=0.4, anchor="center")
        for index, (label, command) in enumerate(buttons):
            BevelButton(
                self._button_holder,
                text=label,
                font=self._fonts.body,
                command=command,
                default=index == 0,
            ).pack(side="left", padx=4)

    def _on_link_clicked(self, _event) -> None:
        if self._link_target and self._on_link is not None:
            self._on_link(self._link_target)
