import { h, clear } from '../core/dom.js';
import { WindowFrame } from '../components/WindowFrame.js';
import { MinesweeperEngine, GameStatus } from './MinesweeperEngine.js';

const CELL_SIZE_PX = 20;
const MAX_DISPLAY = 999;

const FACE = Object.freeze({
  [GameStatus.READY]: ':)',
  [GameStatus.PLAYING]: ':)',
  [GameStatus.WON]: 'B)',
  [GameStatus.LOST]: 'X(',
});

/**
 * Window hosting the recreation module. The counterpart of
 * app/ui/windows/minesweeper_window.py. The whole grid is redrawn on every
 * move; the board is small enough that incremental updates are unnecessary.
 */
export class MinesweeperWindow {
  /**
   * @param {{ title: string, rows: number, cols: number, mines: number, resultDelayMs: number,
   *           onClose: () => void, onFinished: (won: boolean) => void }} options
   */
  constructor({ title, rows, cols, mines, resultDelayMs, onClose, onFinished }) {
    this.resultDelayMs = resultDelayMs;
    this.onFinished = onFinished;
    this._resultTimeout = null;
    this.engine = new MinesweeperEngine({ rows, cols, mines });
    this.elapsedSeconds = 0;
    this._interval = null;

    this.frame = new WindowFrame({
      title,
      closable: true,
      onClose: () => {
        this.destroy();
        onClose();
      },
    });

    this.minesEl = h('div', { class: 'mines__counter' });
    this.timeEl = h('div', { class: 'mines__counter' });
    this.faceEl = h('button', { class: 'btn mines__face', onClick: () => this._restart() });
    this.gridEl = h('div', {
      class: 'mines__grid',
      style: { gridTemplateColumns: `repeat(${cols}, ${CELL_SIZE_PX}px)` },
      onContextmenu: (event) => event.preventDefault(),
    });

    this.frame.bodyEl.append(
      h(
        'div',
        { class: 'mines' },
        h('div', { class: 'mines__header' }, this.minesEl, this.faceEl, this.timeEl),
        this.gridEl
      )
    );

    this._render();
  }

  mount(parent, position) {
    this.frame.mount(parent, position);
    return this;
  }

  destroy() {
    this._stopTimer();
    if (this._resultTimeout) {
      clearTimeout(this._resultTimeout);
      this._resultTimeout = null;
    }
    this.frame.destroy();
  }

  _restart() {
    // The window is about to close; a new game would be discarded.
    if (this.engine.isOver) return;
    this._stopTimer();
    this.elapsedSeconds = 0;
    this.engine.reset();
    this._render();
  }

  _onReveal(cell) {
    const wasReady = this.engine.status === GameStatus.READY;
    this.engine.reveal(cell.row, cell.col);
    if (wasReady && this.engine.status === GameStatus.PLAYING) {
      this._startTimer();
    }
    if (this.engine.isOver) {
      this._stopTimer();
      // Leave the final board visible briefly before returning.
      this._resultTimeout = setTimeout(() => {
        const won = this.engine.status === GameStatus.WON;
        this.destroy();
        this.onFinished(won);
      }, this.resultDelayMs);
    }
    this._render();
  }

  _onFlag(event, cell) {
    event.preventDefault();
    this.engine.toggleFlag(cell.row, cell.col);
    this._render();
  }

  _startTimer() {
    this._interval = setInterval(() => {
      this.elapsedSeconds = Math.min(this.elapsedSeconds + 1, MAX_DISPLAY);
      this.timeEl.textContent = formatCounter(this.elapsedSeconds);
    }, 1000);
  }

  _stopTimer() {
    if (this._interval) {
      clearInterval(this._interval);
      this._interval = null;
    }
  }

  _render() {
    this.minesEl.textContent = formatCounter(this.engine.minesRemaining);
    this.timeEl.textContent = formatCounter(this.elapsedSeconds);
    this.faceEl.textContent = FACE[this.engine.status];

    clear(this.gridEl);
    for (const cell of this.engine.cells) {
      this.gridEl.append(this._renderCell(cell));
    }
  }

  _renderCell(cell) {
    const classes = ['mines__cell'];
    let content = '';

    if (cell.revealed) {
      classes.push('mines__cell--revealed');
      if (cell.mine) {
        content = '●';
        if (cell === this.engine.detonated) classes.push('mines__cell--detonated');
      } else if (cell.adjacent > 0) {
        content = String(cell.adjacent);
        classes.push(`mines__cell--n${cell.adjacent}`);
      }
    } else if (cell.flagged) {
      content = '⚑';
      classes.push('mines__cell--flagged');
    }

    return h(
      'button',
      {
        class: classes.join(' '),
        tabindex: '-1',
        onClick: () => this._onReveal(cell),
        onContextmenu: (event) => this._onFlag(event, cell),
      },
      content
    );
  }
}

function formatCounter(value) {
  const clamped = Math.max(-99, Math.min(MAX_DISPLAY, value));
  return clamped < 0
    ? '-' + String(Math.abs(clamped)).padStart(2, '0')
    : String(clamped).padStart(3, '0');
}
