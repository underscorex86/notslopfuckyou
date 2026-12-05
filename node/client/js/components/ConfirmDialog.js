import { h } from '../core/dom.js';
import { WindowFrame } from './WindowFrame.js';

// Matches _DIALOG_OFFSET in app/ui/presenter.py.
const CASCADE_OFFSET = { x: 30, y: 78 };

/**
 * Modal Yes/No dialog. Resolves with `true` for Yes and `false` for No.
 * The counterpart of app/ui/windows/confirm_dialog.py.
 *
 * The dialog cannot be dismissed any other way. Closing via the title bar or
 * Escape was removed on purpose: both mapped ambiguously onto "No" and the
 * flow requires an explicit answer.
 */
export class ConfirmDialog {
  /**
   * @param {HTMLElement} parent
   * @param {{ title: string, question: string, yesLabel: string, noLabel: string, anchor: HTMLElement }} options
   * @returns {Promise<boolean>}
   */
  static open(parent, { title, question, yesLabel, noLabel, anchor }) {
    return new Promise((resolve) => {
      const overlay = h('div', { class: 'modal-overlay' });
      const frame = new WindowFrame({ title, className: 'dialog' });

      const finish = (answer) => {
        frame.destroy();
        overlay.remove();
        resolve(answer);
      };

      frame.bodyEl.append(
        h(
          'div',
          { class: 'message-row' },
          h('div', { class: 'icon', 'aria-hidden': 'true' }, '?'),
          h('div', { class: 'message-row__text' }, question)
        ),
        h(
          'div',
          { class: 'button-row' },
          h('button', { class: 'btn btn--default', onClick: () => finish(true) }, yesLabel),
          h('button', { class: 'btn', onClick: () => finish(false) }, noLabel)
        )
      );

      parent.append(overlay);
      // Cascade off the main window so its message stays readable.
      frame.mount(overlay, {
        x: anchor.offsetLeft + CASCADE_OFFSET.x,
        y: anchor.offsetTop + CASCADE_OFFSET.y,
      });
    });
  }
}
