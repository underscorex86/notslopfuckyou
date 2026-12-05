"""Visual constants for the classic desktop look.

All colours and metrics are defined here so the theme can be swapped later.
(A dark theme was requested and declined: it would not be period-accurate.)
"""

from __future__ import annotations

SURFACE = "#c0c0c0"
TEXT = "#000000"
TEXT_DISABLED = "#808080"
LIGHT = "#ffffff"
SHADOW = "#808080"
DARK = "#000000"

TITLE_GRADIENT_START = (0, 0, 128)
TITLE_GRADIENT_END = (16, 132, 208)
TITLE_TEXT = "#ffffff"
TITLE_HEIGHT = 18

LED_BACKGROUND = "#000000"
LED_FOREGROUND = "#ff0000"

DETONATED = "#ff0000"
FLAG = "#ff0000"

# Index is the number of adjacent mines.
NUMBER_COLOURS = (
    None,
    "#0000ff",
    "#008000",
    "#ff0000",
    "#000080",
    "#800000",
    "#008080",
    "#000000",
    "#808080",
)

CONTENT_WIDTH = 360
MESSAGE_ROW_HEIGHT = 68
BUTTON_ROW_HEIGHT = 38
CELL_SIZE = 20
