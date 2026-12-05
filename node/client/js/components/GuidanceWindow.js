import { h, clear } from '../core/dom.js';
import { WindowFrame } from './WindowFrame.js';

/**
 * The primary application window. Purely presentational: it renders the view
 * model it is given and reports button presses through the callbacks in that
 * view model. The counterpart of app/ui/windows/guidance_window.py.
 */
export class GuidanceWindow {
  constructor({ title }) {
    // The main window's close button closes the whole application window.
    this.frame = new WindowFrame({
      title,
      className: 'guidance',
      closable: true,
      onClose: () => window.close(),
    });

    this.messageEl = h('div', { role: 'status', 'aria-live': 'polite' });
    // Shown as the bare address, deliberately unstyled.
    this.linkEl = h('a', { target: '_blank', rel: 'noopener noreferrer', hidden: true });
    this.textEl = h('div', { class: 'message-row__text' }, this.messageEl, this.linkEl);
    this.buttonRowEl = h('div', { class: 'button-row' });
    this.statusEl = h('div', { class: 'window__status-field' });

    this.frame.bodyEl.append(
      h(
        'div',
        { class: 'message-row' },
        h('div', { class: 'icon icon--info', 'aria-hidden': 'true' }, 'i'),
        this.textEl
      ),
      this.buttonRowEl,
      h('div', { class: 'window__statusbar' }, this.statusEl)
    );
  }

  mount(parent) {
    this.frame.mount(parent);
    return this;
  }

  /**
   * @param {{
   *   message: string,
   *   status: string,
   *   link?: string | null,
   *   disabled?: boolean,
   *   buttons: Array<{ label: string, onClick: () => void }>
   * }} viewModel
   */
  update({ message, status, link = null, disabled = false, buttons = [] }) {
    this.messageEl.textContent = message;
    this.linkEl.hidden = !link;
    this.linkEl.textContent = link || '';
    if (link) {
      this.linkEl.href = link;
    } else {
      this.linkEl.removeAttribute('href');
    }
    this.statusEl.textContent = status;

    clear(this.buttonRowEl);
    buttons.forEach((button, index) => {
      this.buttonRowEl.append(
        h(
          'button',
          {
            class: index === 0 ? 'btn btn--default' : 'btn',
            disabled,
            onClick: button.onClick,
          },
          button.label
        )
      );
    });
  }
}
