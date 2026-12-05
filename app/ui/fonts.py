"""Font resolution.

The preferred face only exists on Windows, so each role walks a list of
candidates and takes the first one the system actually has. Sizes are given
in pixels (negative values in Tk) so the layout is identical at any DPI.
"""

from __future__ import annotations

from tkinter import font as tkfont
from typing import Sequence

_UI_CANDIDATES = (
    "MS Sans Serif",
    "Microsoft Sans Serif",
    "Tahoma",
    "Geneva",
    "DejaVu Sans",
    "Liberation Sans",
    "Helvetica",
)
_MONO_CANDIDATES = ("Courier New", "DejaVu Sans Mono", "Liberation Mono", "Courier")
_SERIF_CANDIDATES = ("Times New Roman", "DejaVu Serif", "Liberation Serif", "Times")
_BOLD_CANDIDATES = ("Arial", "DejaVu Sans", "Liberation Sans", "Helvetica")


class FontSet:
    def __init__(self, root) -> None:
        available = {name.lower() for name in tkfont.families(root)}

        ui = _first_available(_UI_CANDIDATES, available)
        mono = _first_available(_MONO_CANDIDATES, available)
        serif = _first_available(_SERIF_CANDIDATES, available)
        bold = _first_available(_BOLD_CANDIDATES, available)

        self.body = tkfont.Font(root=root, family=ui, size=-11)
        self.title = tkfont.Font(root=root, family=ui, size=-11, weight="bold")
        self.message = tkfont.Font(root=root, family=ui, size=-12)
        self.led = tkfont.Font(root=root, family=mono, size=-20, weight="bold")
        self.face = tkfont.Font(root=root, family=mono, size=-12, weight="bold")
        self.cell = tkfont.Font(root=root, family=bold, size=-13, weight="bold")
        self.icon = tkfont.Font(root=root, family=serif, size=-22, weight="bold")
        self.icon_italic = tkfont.Font(
            root=root, family=serif, size=-22, weight="bold", slant="italic"
        )


def _first_available(candidates: Sequence[str], available) -> str:
    for name in candidates:
        if name.lower() in available:
            return name
    # Tk substitutes its default face for unknown families.
    return candidates[-1]
