"""Window frame: border, title bar and a body for content.

In classic mode the operating system frame is removed and replaced with our
own. In native mode the system frame is kept and only the body is provided.
Content components never need to know which mode is active.
"""

from __future__ import annotations

import tkinter as tk
from typing import Callable, Optional

from app.ui import theme
from app.ui.widgets.title_bar import TitleBar


class WindowChrome:
    def __init__(
        self,
        toplevel,
        *,
        title: str,
        fonts,
        native: bool,
        closable: bool = True,
        on_close: Optional[Callable[[], None]] = None,
    ) -> None:
        self.toplevel = toplevel
        self._closable = closable
        self._on_close = on_close

        toplevel.configure(bg=theme.SURFACE)
        toplevel.resizable(False, False)

        if native:
            toplevel.title(title)
            toplevel.protocol("WM_DELETE_WINDOW", self._handle_close)
            self.body = tk.Frame(toplevel, bg=theme.SURFACE, padx=2, pady=2)
            self.body.pack(fill="both", expand=True)
            return

        toplevel.overrideredirect(True)
        border = tk.Frame(toplevel, bg=theme.SURFACE, relief="raised", bd=2)
        border.pack(fill="both", expand=True)
        inner = tk.Frame(border, bg=theme.SURFACE, padx=2, pady=2)
        inner.pack(fill="both", expand=True)

        TitleBar(
            inner,
            title=title,
            fonts=fonts,
            closable=closable,
            on_close=self._handle_close,
            drag_target=toplevel,
        ).pack(fill="x")

        self.body = tk.Frame(inner, bg=theme.SURFACE)
        self.body.pack(fill="both", expand=True)

    def move_to(self, x: int, y: int) -> None:
        self.toplevel.geometry(f"+{int(x)}+{int(y)}")

    def center_on_screen(self) -> None:
        self.toplevel.update_idletasks()
        width = self.toplevel.winfo_reqwidth()
        height = self.toplevel.winfo_reqheight()
        x = (self.toplevel.winfo_screenwidth() - width) // 2
        # Slightly above centre, which is where dialogs traditionally sit.
        y = (self.toplevel.winfo_screenheight() - height) // 3
        self.move_to(x, y)

    def _handle_close(self) -> None:
        if self._closable and self._on_close is not None:
            self._on_close()
