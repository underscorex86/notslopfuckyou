export const GameStatus = Object.freeze({
  READY: 'ready',
  PLAYING: 'playing',
  WON: 'won',
  LOST: 'lost',
});

/**
 * Rules engine for the recreation module.
 *
 * This is a line-for-line port of app/recreation/minesweeper_engine.py. If
 * you change the rules in one, change them in the other.
 *
 * Mines are placed on the first reveal rather than at construction so the
 * first cell and its neighbours are always safe.
 */
export class MinesweeperEngine {
  constructor({ rows = 9, cols = 9, mines = 10, random = Math.random } = {}) {
    this.rows = rows;
    this.cols = cols;
    // At least nine cells must stay free for the safe first click.
    this.mineCount = Math.max(1, Math.min(mines, rows * cols - 9));
    this.random = random;
    this.reset();
  }

  reset() {
    this.status = GameStatus.READY;
    this.flagsPlaced = 0;
    this.revealedCount = 0;
    this.detonated = null;
    this.cells = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        this.cells.push({ row: r, col: c, mine: false, revealed: false, flagged: false, adjacent: 0 });
      }
    }
  }

  cellAt(row, col) {
    if (row < 0 || col < 0 || row >= this.rows || col >= this.cols) return null;
    return this.cells[row * this.cols + col];
  }

  get minesRemaining() {
    return this.mineCount - this.flagsPlaced;
  }

  get isOver() {
    return this.status === GameStatus.WON || this.status === GameStatus.LOST;
  }

  toggleFlag(row, col) {
    const cell = this.cellAt(row, col);
    if (!cell || cell.revealed || this.isOver) return;
    cell.flagged = !cell.flagged;
    this.flagsPlaced += cell.flagged ? 1 : -1;
  }

  reveal(row, col) {
    const start = this.cellAt(row, col);
    if (!start || start.revealed || start.flagged || this.isOver) return;

    if (this.status === GameStatus.READY) {
      this._placeMines(start);
      this.status = GameStatus.PLAYING;
    }

    if (start.mine) {
      start.revealed = true;
      this.detonated = start;
      this.status = GameStatus.LOST;
      for (const cell of this.cells) {
        if (cell.mine) cell.revealed = true;
      }
      return;
    }

    // Iterative flood fill; recursion depth was a problem on large boards.
    const stack = [start];
    while (stack.length > 0) {
      const cell = stack.pop();
      if (cell.revealed || cell.flagged) continue;
      cell.revealed = true;
      this.revealedCount += 1;
      if (cell.adjacent === 0) {
        for (const neighbour of this._neighbours(cell)) {
          if (!neighbour.revealed && !neighbour.mine) stack.push(neighbour);
        }
      }
    }

    if (this.revealedCount === this.rows * this.cols - this.mineCount) {
      this.status = GameStatus.WON;
      for (const cell of this.cells) {
        if (cell.mine && !cell.flagged) {
          cell.flagged = true;
          this.flagsPlaced += 1;
        }
      }
    }
  }

  _placeMines(safeCell) {
    const excluded = new Set([safeCell, ...this._neighbours(safeCell)]);
    const candidates = this.cells.filter((cell) => !excluded.has(cell));

    // Partial Fisher-Yates shuffle: only the first `mineCount` slots matter.
    for (let i = 0; i < this.mineCount; i++) {
      const j = i + Math.floor(this.random() * (candidates.length - i));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      candidates[i].mine = true;
    }

    for (const cell of this.cells) {
      cell.adjacent = this._neighbours(cell).filter((n) => n.mine).length;
    }
  }

  _neighbours(cell) {
    const result = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const neighbour = this.cellAt(cell.row + dr, cell.col + dc);
        if (neighbour) result.push(neighbour);
      }
    }
    return result;
  }
}
