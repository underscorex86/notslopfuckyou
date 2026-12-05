import { h } from '../core/dom.js';

/**
 * Taskbar with a clock.
 *
 * Only the Node runtime has this. The Python runtime opens real windows on
 * the real desktop, which already has a taskbar. The Start button is
 * decorative.
 */
export class Taskbar {
  constructor(rootEl, { title }) {
    this.clockEl = h('div', { class: 'taskbar__clock' });
    rootEl.append(
      h('button', { class: 'btn taskbar__start', type: 'button' }, 'Start'),
      h('div', { class: 'taskbar__tasks' }, h('div', { class: 'taskbar__task' }, title)),
      this.clockEl
    );
    this._tick();
    setInterval(() => this._tick(), 1000);
  }

  _tick() {
    this.clockEl.textContent = new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  }
}
