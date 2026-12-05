import { h } from '../core/dom.js';

let topZIndex = 100;

/**
 * A draggable window inside the desktop: title bar and body.
 * The counterpart of app/ui/widgets/window_chrome.py.
 */
export class WindowFrame {
  /**
   * @param {{ title: string, closable?: boolean, onClose?: () => void, className?: string }} options
   */
  constructor({ title, closable = false, onClose = null, className = '' }) {
    this.onClose = onClose;

    this.closeButton = h(
      'button',
      {
        class: 'btn window__control',
        'aria-label': 'Close',
        disabled: !closable,
        onClick: () => this.onClose && this.onClose(),
      },
      'x'
    );
    this.titlebarEl = h(
      'div',
      { class: 'window__titlebar' },
      h('span', { class: 'window__title' }, title),
      h('div', { class: 'window__controls' }, this.closeButton)
    );
    this.bodyEl = h('div', { class: 'window__body' });
    this.el = h('div', { class: `window ${className}`.trim() }, this.titlebarEl, this.bodyEl);

    this.el.addEventListener('mousedown', () => this.bringToFront());
    this._enableDragging();
  }

  mount(parent, position = null) {
    this.parent = parent;
    parent.append(this.el);
    if (position) {
      this.moveTo(position.x, position.y);
    } else {
      this.center();
    }
    this.bringToFront();
    return this;
  }

  center() {
    const bounds = this.parent.getBoundingClientRect();
    const x = Math.max(0, (bounds.width - this.el.offsetWidth) / 2);
    // Near the top, leaving room below for secondary windows.
    const y = Math.max(0, (bounds.height - this.el.offsetHeight) / 8);
    this.moveTo(x, y);
  }

  moveTo(x, y) {
    this.el.style.left = `${Math.round(x)}px`;
    this.el.style.top = `${Math.round(y)}px`;
  }

  bringToFront() {
    topZIndex += 1;
    this.el.style.zIndex = String(topZIndex);
  }

  destroy() {
    this.el.remove();
  }

  _enableDragging() {
    let origin = null;

    const onMove = (event) => {
      if (!origin) return;
      const bounds = this.parent.getBoundingClientRect();
      const x = origin.left + (event.clientX - origin.x);
      const y = origin.top + (event.clientY - origin.y);
      // Keep at least part of the title bar reachable.
      this.moveTo(
        Math.min(Math.max(x, 40 - this.el.offsetWidth), bounds.width - 40),
        Math.min(Math.max(y, 0), bounds.height - 20)
      );
    };

    const onUp = () => {
      origin = null;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };

    this.titlebarEl.addEventListener('mousedown', (event) => {
      if (event.button !== 0 || event.target.closest('.window__controls')) return;
      origin = {
        x: event.clientX,
        y: event.clientY,
        left: this.el.offsetLeft,
        top: this.el.offsetTop,
      };
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
      event.preventDefault();
    });
  }
}
