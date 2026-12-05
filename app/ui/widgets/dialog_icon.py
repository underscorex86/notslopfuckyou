"""The round icon shown beside a message."""

from __future__ import annotations

import tkinter as tk

from app.ui import theme

_SIZE = 36
_DIAMETER = 30
_GLYPH_COLOUR = "#0000c0"


class DialogIcon(tk.Canvas):
    INFO = "info"
    QUESTION = "question"

    def __init__(self, master, *, kind: str, fonts) -> None:
        super().__init__(
            master,
            width=_SIZE,
            height=_SIZE,
            bd=0,
            highlightthickness=0,
            bg=theme.SURFACE,
        )
        # Drop shadow first, then the disc on top of it.
        self.create_oval(4, 4, 4 + _DIAMETER, 4 + _DIAMETER, fill=theme.SHADOW, outline="")
        self.create_oval(1, 1, 1 + _DIAMETER, 1 + _DIAMETER, fill=theme.LIGHT, outline=theme.DARK)

        if kind == self.QUESTION:
            glyph, font = "?", fonts.icon
        else:
            glyph, font = "i", fonts.icon_italic

        self.create_text(
            1 + _DIAMETER // 2,
            1 + _DIAMETER // 2,
            text=glyph,
            font=font,
            fill=_GLYPH_COLOUR,
        )
