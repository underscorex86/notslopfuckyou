"""Operating system specific window behaviour."""

from __future__ import annotations

import sys

_GWL_EXSTYLE = -20
_WS_EX_APPWINDOW = 0x00040000
_WS_EX_TOOLWINDOW = 0x00000080


def resolve_native_chrome(setting: str) -> bool:
    """Decide whether windows use the operating system's own frame.

    "classic" draws the frame ourselves, "native" leaves it to the system and
    "auto" picks per platform. Frameless windows lose keyboard focus on
    macOS, so "auto" means native there and classic everywhere else.
    """
    setting = (setting or "auto").lower()
    if setting == "native":
        return True
    if setting == "classic":
        return False
    return sys.platform == "darwin"


def ensure_taskbar_presence(root) -> None:
    """Give a frameless main window a taskbar button on Windows.

    Windows treats frameless top-level windows as tool windows, which hides
    them from the taskbar and from Alt+Tab. Flipping the extended style and
    re-mapping the window restores both. No-op on other platforms.
    """
    if sys.platform != "win32":
        return
    try:
        import ctypes

        user32 = ctypes.windll.user32
        hwnd = user32.GetParent(root.winfo_id())
        style = user32.GetWindowLongW(hwnd, _GWL_EXSTYLE)
        style = (style & ~_WS_EX_TOOLWINDOW) | _WS_EX_APPWINDOW
        user32.SetWindowLongW(hwnd, _GWL_EXSTYLE, style)
        # The style change only takes effect when the window is mapped again.
        root.withdraw()
        root.after(10, root.deiconify)
    except Exception:  # noqa: BLE001 - cosmetic; never worth failing startup over
        pass
