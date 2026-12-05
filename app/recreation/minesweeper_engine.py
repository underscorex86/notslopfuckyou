"""Rules engine for the recreation module.

Contains no interface code so it can be unit tested in isolation.

Mines are placed on the first reveal rather than at construction so the first
cell and its neighbours are always safe.
"""

from __future__ import annotations

import random as _random
from dataclasses import dataclass
from typing import Callable, List, Optional


class GameStatus:
    READY = "ready"
    PLAYING = "playing"
    WON = "won"
    LOST = "lost"


@dataclass
class Cell:
    row: int
    col: int
    mine: bool = False
    revealed: bool = False
    flagged: bool = False
    adjacent: int = 0


class MinesweeperEngine:
    def __init__(
        self,
        rows: int = 9,
        cols: int = 9,
        mines: int = 10,
        random: Optional[Callable[[], float]] = None,
    ) -> None:
        self.rows = rows
        self.cols = cols
        # At least nine cells must stay free for the safe first click.
        self.mine_count = max(1, min(mines, rows * cols - 9))
        self._random = random or _random.random
        self.reset()

    def reset(self) -> None:
        self.status = GameStatus.READY
        self.flags_placed = 0
        self.revealed_count = 0
        self.detonated: Optional[Cell] = None
        self.cells: List[Cell] = [
            Cell(row, col) for row in range(self.rows) for col in range(self.cols)
        ]

    def cell_at(self, row: int, col: int) -> Optional[Cell]:
        if row < 0 or col < 0 or row >= self.rows or col >= self.cols:
            return None
        return self.cells[row * self.cols + col]

    @property
    def mines_remaining(self) -> int:
        return self.mine_count - self.flags_placed

    @property
    def is_over(self) -> bool:
        return self.status in (GameStatus.WON, GameStatus.LOST)

    def toggle_flag(self, row: int, col: int) -> None:
        cell = self.cell_at(row, col)
        if cell is None or cell.revealed or self.is_over:
            return
        cell.flagged = not cell.flagged
        self.flags_placed += 1 if cell.flagged else -1

    def reveal(self, row: int, col: int) -> None:
        start = self.cell_at(row, col)
        if start is None or start.revealed or start.flagged or self.is_over:
            return

        if self.status == GameStatus.READY:
            self._place_mines(start)
            self.status = GameStatus.PLAYING

        if start.mine:
            start.revealed = True
            self.detonated = start
            self.status = GameStatus.LOST
            for cell in self.cells:
                if cell.mine:
                    cell.revealed = True
            return

        # Iterative flood fill; recursion depth was a problem on large boards.
        stack = [start]
        while stack:
            cell = stack.pop()
            if cell.revealed or cell.flagged:
                continue
            cell.revealed = True
            self.revealed_count += 1
            if cell.adjacent == 0:
                stack.extend(
                    n for n in self._neighbours(cell) if not n.revealed and not n.mine
                )

        if self.revealed_count == self.rows * self.cols - self.mine_count:
            self.status = GameStatus.WON
            for cell in self.cells:
                if cell.mine and not cell.flagged:
                    cell.flagged = True
                    self.flags_placed += 1

    def _place_mines(self, safe_cell: Cell) -> None:
        excluded = {id(safe_cell)} | {id(n) for n in self._neighbours(safe_cell)}
        candidates = [cell for cell in self.cells if id(cell) not in excluded]

        # Partial Fisher-Yates shuffle: only the first `mine_count` slots matter.
        for i in range(self.mine_count):
            j = i + int(self._random() * (len(candidates) - i))
            candidates[i], candidates[j] = candidates[j], candidates[i]
            candidates[i].mine = True

        for cell in self.cells:
            cell.adjacent = sum(1 for n in self._neighbours(cell) if n.mine)

    def _neighbours(self, cell: Cell) -> List[Cell]:
        result = []
        for d_row in (-1, 0, 1):
            for d_col in (-1, 0, 1):
                if d_row == 0 and d_col == 0:
                    continue
                neighbour = self.cell_at(cell.row + d_row, cell.col + d_col)
                if neighbour is not None:
                    result.append(neighbour)
        return result
