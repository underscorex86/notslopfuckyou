"""Window hosting the recreation module.

The whole board is redrawn on every move. It is small enough that
incremental updates are unnecessary.
"""

from __future__ import annotations

import tkinter as tk
from typing import Callable, Tuple

from app.recreation.minesweeper_engine import Cell, GameStatus, MinesweeperEngine
from app.ui import theme
from app.ui.widgets.bevel_button import BevelButton
from app.ui.widgets.window_chrome import WindowChrome

_MAX_DISPLAY = 999
_FACES = {
    GameStatus.READY: ":)",
    GameStatus.PLAYING: ":)",
    GameStatus.WON: "B)",
    GameStatus.LOST: "X(",
}


class MinesweeperWindow:
    def __init__(
        self,
        root,
        *,
        title: str,
        rows: int,
        cols: int,
        mines: int,
        fonts,
        native_chrome: bool,
        position: Tuple[int, int],
        result_delay_ms: int,
        on_close: Callable[[], None],
        on_finished: Callable[[bool], None],
    ) -> None:
        self._fonts = fonts
        self._on_close = on_close
        self._on_finished = on_finished
        self._result_delay_ms = result_delay_ms
        self._result_handle = None
        self._engine = MinesweeperEngine(rows=rows, cols=cols, mines=mines)
        self._elapsed_seconds = 0
        self._timer_handle = None

        self._top = tk.Toplevel(root)
        self._top.withdraw()
        chrome = WindowChrome(
            self._top,
            title=title,
            fonts=fonts,
            native=native_chrome,
            closable=True,
            on_close=self.close,
        )
        content = tk.Frame(chrome.body, bg=theme.SURFACE, padx=6, pady=6)
        content.pack()

        header = tk.Frame(content, bg=theme.SURFACE, relief="sunken", bd=2)
        header.pack(fill="x", pady=(0, 6))
        self._mines_label = self._build_counter(header)
        self._mines_label.pack(side="left", padx=4, pady=4)
        self._time_label = self._build_counter(header)
        self._time_label.pack(side="right", padx=4, pady=4)
        self._face = BevelButton(
            header, text=":)", font=fonts.face, command=self._restart, compact=True
        )
        self._face.place(relx=0.5, rely=0.5, anchor="center", width=26, height=26)

        board_border = tk.Frame(content, bg=theme.SURFACE, relief="sunken", bd=2)
        board_border.pack()
        self._canvas = tk.Canvas(
            board_border,
            width=cols * theme.CELL_SIZE,
            height=rows * theme.CELL_SIZE,
            bd=0,
            highlightthickness=0,
            bg=theme.SURFACE,
        )
        self._canvas.pack()
        self._canvas.bind("<ButtonRelease-1>", self._on_reveal)
        # Secondary click is button 3 on Windows and Linux, button 2 on macOS.
        self._canvas.bind("<ButtonPress-2>", self._on_flag)
        self._canvas.bind("<ButtonPress-3>", self._on_flag)
        self._canvas.bind("<Control-ButtonPress-1>", self._on_flag)

        self._render()

        chrome.move_to(*position)
        self._top.transient(root)
        self._top.deiconify()
        self._top.lift()

    def close(self) -> None:
        """Closed by the user through the title bar."""
        self._dispose()
        self._on_close()

    def _finish(self) -> None:
        """Closed by the game ending."""
        won = self._engine.status == GameStatus.WON
        self._dispose()
        self._on_finished(won)

    def _dispose(self) -> None:
        self._stop_timer()
        if self._result_handle is not None:
            self._top.after_cancel(self._result_handle)
            self._result_handle = None
        self._top.destroy()

    # --- input ----------------------------------------------------------------

    def _cell_from_event(self, event):
        return self._engine.cell_at(event.y // theme.CELL_SIZE, event.x // theme.CELL_SIZE)

    def _on_reveal(self, event) -> None:
        # Control-click is a flag gesture and must not also reveal.
        if event.state & 0x0004:
            return
        cell = self._cell_from_event(event)
        if cell is None:
            return
        was_ready = self._engine.status == GameStatus.READY
        self._engine.reveal(cell.row, cell.col)
        if was_ready and self._engine.status == GameStatus.PLAYING:
            self._start_timer()
        if self._engine.is_over:
            self._stop_timer()
            # Leave the final board visible briefly before returning.
            self._result_handle = self._top.after(self._result_delay_ms, self._finish)
        self._render()

    def _on_flag(self, event) -> None:
        cell = self._cell_from_event(event)
        if cell is None:
            return
        self._engine.toggle_flag(cell.row, cell.col)
        self._render()

    def _restart(self) -> None:
        if self._engine.is_over:
            # The window is about to close; a new game would be discarded.
            return
        self._stop_timer()
        self._elapsed_seconds = 0
        self._engine.reset()
        self._render()

    # --- timer ----------------------------------------------------------------

    def _start_timer(self) -> None:
        self._timer_handle = self._top.after(1000, self._tick)

    def _tick(self) -> None:
        self._elapsed_seconds = min(self._elapsed_seconds + 1, _MAX_DISPLAY)
        self._time_label.configure(text=_format_counter(self._elapsed_seconds))
        self._timer_handle = self._top.after(1000, self._tick)

    def _stop_timer(self) -> None:
        if self._timer_handle is not None:
            self._top.after_cancel(self._timer_handle)
            self._timer_handle = None

    # --- rendering ------------------------------------------------------------

    def _build_counter(self, master) -> tk.Label:
        return tk.Label(
            master,
            font=self._fonts.led,
            bg=theme.LED_BACKGROUND,
            fg=theme.LED_FOREGROUND,
            relief="sunken",
            bd=1,
            padx=2,
            pady=0,
        )

    def _render(self) -> None:
        self._mines_label.configure(text=_format_counter(self._engine.mines_remaining))
        self._time_label.configure(text=_format_counter(self._elapsed_seconds))
        self._face.configure(text=_FACES[self._engine.status])

        self._canvas.delete("all")
        for cell in self._engine.cells:
            self._draw_cell(cell)

    def _draw_cell(self, cell: Cell) -> None:
        size = theme.CELL_SIZE
        x0, y0 = cell.col * size, cell.row * size
        x1, y1 = x0 + size, y0 + size
        cx, cy = x0 + size // 2, y0 + size // 2
        canvas = self._canvas

        if not cell.revealed:
            # Raised bevel: light top-left, shadow bottom-right, face on top.
            canvas.create_rectangle(x0, y0, x1, y1, fill=theme.LIGHT, outline="")
            canvas.create_polygon(
                x1, y0, x1, y1, x0, y1, x0 + 2, y1 - 2, x1 - 2, y1 - 2, x1 - 2, y0 + 2,
                fill=theme.SHADOW,
                outline="",
            )
            canvas.create_rectangle(
                x0 + 2, y0 + 2, x1 - 2, y1 - 2, fill=theme.SURFACE, outline=""
            )
            if cell.flagged:
                canvas.create_line(cx + 1, cy - 6, cx + 1, cy + 5, fill=theme.DARK)
                canvas.create_line(cx - 3, cy + 5, cx + 5, cy + 5, fill=theme.DARK)
                canvas.create_polygon(
                    cx + 1, cy - 6, cx + 1, cy, cx - 5, cy - 3, fill=theme.FLAG, outline=""
                )
            return

        fill = theme.DETONATED if cell is self._engine.detonated else theme.SURFACE
        canvas.create_rectangle(x0, y0, x1, y1, fill=fill, outline=theme.SHADOW)

        if cell.mine:
            canvas.create_oval(cx - 5, cy - 5, cx + 5, cy + 5, fill=theme.DARK, outline="")
            canvas.create_line(cx - 7, cy, cx + 8, cy, fill=theme.DARK)
            canvas.create_line(cx, cy - 7, cx, cy + 8, fill=theme.DARK)
            canvas.create_rectangle(cx - 3, cy - 3, cx - 1, cy - 1, fill=theme.LIGHT, outline="")
        elif cell.adjacent > 0:
            canvas.create_text(
                cx + 1,
                cy,
                text=str(cell.adjacent),
                font=self._fonts.cell,
                fill=theme.NUMBER_COLOURS[cell.adjacent],
            )


def _format_counter(value: int) -> str:
    clamped = max(-99, min(_MAX_DISPLAY, value))
    if clamped < 0:
        return "-" + str(abs(clamped)).zfill(2)
    return str(clamped).zfill(3)
