"""Gradient title bar with a close button. Dragging it moves the window."""

from __future__ import annotations

import tkinter as tk
from typing import Callable

from app.ui import theme
from app.ui.widgets.bevel_button import BevelButton

_CLOSE_WIDTH = 16
_CLOSE_HEIGHT = 14
_GRADIENT_STEP = 2


class TitleBar(tk.Canvas):
    def __init__(
        self,
        master,
        *,
        title: str,
        fonts,
        closable: bool,
        on_close: Callable[[], None],
        drag_target,
    ) -> None:
        super().__init__(
            master,
            # Width comes from the window content; the canvas only stretches.
            width=1,
            height=theme.TITLE_HEIGHT,
            bd=0,
            highlightthickness=0,
            bg=_to_hex(theme.TITLE_GRADIENT_START),
        )
        self._title = title
        self._fonts = fonts
        self._drag_target = drag_target
        self._drag_offset = None

        self._close_button = BevelButton(
            self,
            text="x",
            font=fonts.title,
            command=on_close,
            enabled=closable,
            compact=True,
        )

        self.bind("<Configure>", self._redraw)
        self.bind("<ButtonPress-1>", self._on_drag_start)
        self.bind("<B1-Motion>", self._on_drag)

    def _redraw(self, _event=None) -> None:
        self.delete("all")
        width = max(self.winfo_width(), 1)
        height = theme.TITLE_HEIGHT

        for x in range(0, width, _GRADIENT_STEP):
            colour = _interpolate(
                theme.TITLE_GRADIENT_START, theme.TITLE_GRADIENT_END, x / width
            )
            self.create_rectangle(x, 0, x + _GRADIENT_STEP, height, fill=colour, outline="")

        self.create_text(
            4,
            height // 2,
            text=self._title,
            anchor="w",
            fill=theme.TITLE_TEXT,
            font=self._fonts.title,
        )
        self.create_window(
            width - 2,
            height // 2,
            window=self._close_button,
            anchor="e",
            width=_CLOSE_WIDTH,
            height=_CLOSE_HEIGHT,
        )

    def _on_drag_start(self, event) -> None:
        self._drag_offset = (
            event.x_root - self._drag_target.winfo_x(),
            event.y_root - self._drag_target.winfo_y(),
        )

    def _on_drag(self, event) -> None:
        if self._drag_offset is None:
            return
        x = event.x_root - self._drag_offset[0]
        # Keep the title bar reachable; a window dragged above the screen
        # edge cannot be dragged back.
        y = max(0, event.y_root - self._drag_offset[1])
        self._drag_target.geometry(f"+{x}+{y}")


def _interpolate(start, end, ratio: float) -> str:
    return _to_hex(tuple(int(s + (e - s) * ratio) for s, e in zip(start, end)))


def _to_hex(rgb) -> str:
    return "#{:02x}{:02x}{:02x}".format(*rgb)
