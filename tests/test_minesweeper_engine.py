from __future__ import annotations

import unittest

from app.recreation.minesweeper_engine import GameStatus, MinesweeperEngine


class MinesweeperEngineTest(unittest.TestCase):
    def test_first_reveal_and_its_neighbours_are_safe(self):
        for row, col in ((0, 0), (4, 4), (8, 8), (0, 8)):
            with self.subTest(row=row, col=col):
                engine = MinesweeperEngine(rows=9, cols=9, mines=10)
                engine.reveal(row, col)
                self.assertEqual(engine.status, GameStatus.PLAYING)
                for d_row in (-1, 0, 1):
                    for d_col in (-1, 0, 1):
                        cell = engine.cell_at(row + d_row, col + d_col)
                        if cell is not None:
                            self.assertFalse(cell.mine)

    def test_places_the_requested_number_of_mines(self):
        engine = MinesweeperEngine(rows=9, cols=9, mines=10)
        engine.reveal(4, 4)
        self.assertEqual(sum(1 for cell in engine.cells if cell.mine), 10)

    def test_revealing_a_mine_loses_the_game(self):
        engine = MinesweeperEngine(rows=9, cols=9, mines=10)
        engine.reveal(4, 4)
        mine = next(cell for cell in engine.cells if cell.mine)
        engine.reveal(mine.row, mine.col)
        self.assertEqual(engine.status, GameStatus.LOST)
        self.assertIs(engine.detonated, mine)

    def test_revealing_every_safe_cell_wins_the_game(self):
        engine = MinesweeperEngine(rows=9, cols=9, mines=10)
        engine.reveal(4, 4)
        for cell in list(engine.cells):
            if not cell.mine:
                engine.reveal(cell.row, cell.col)
        self.assertEqual(engine.status, GameStatus.WON)
        self.assertEqual(engine.mines_remaining, 0)

    def test_flagged_cells_cannot_be_revealed(self):
        engine = MinesweeperEngine(rows=9, cols=9, mines=10)
        engine.toggle_flag(0, 0)
        engine.reveal(0, 0)
        self.assertFalse(engine.cell_at(0, 0).revealed)
        self.assertEqual(engine.mines_remaining, 9)


if __name__ == "__main__":
    unittest.main()
