import { SessionState, SessionEvent, CONNECTING_TEXT } from '../core/constants.js';
import { TimerRegistry } from '../core/TimerRegistry.js';
import { GuidanceWindow } from '../components/GuidanceWindow.js';
import { ConfirmDialog } from '../components/ConfirmDialog.js';
import { Taskbar } from '../components/Taskbar.js';
import { MinesweeperWindow } from '../recreation/MinesweeperWindow.js';

// Matches _RECREATION_OFFSET in app/ui/presenter.py.
const RECREATION_OFFSET = { x: 60, y: 16 };

/**
 * Client-side orchestrator. The counterpart of app/ui/presenter.py.
 *
 * Responsibilities:
 *   - forward user intent to the server as session events
 *   - schedule the timed follow-ups each session view asks for
 *   - project store state onto the guidance window
 *
 * It does not decide what happens next; the session view does.
 */
export class AppController {
  constructor({ api, store, desktopEl, taskbarEl }) {
    this.api = api;
    this.store = store;
    this.desktopEl = desktopEl;
    this.taskbarEl = taskbarEl;
    this.timers = new TimerRegistry();
    this.guidanceWindow = null;
    this.recreationWindow = null;
    this.labels = {};
    this.windowTitle = document.title;
  }

  async start() {
    try {
      const config = await this.api.fetchClientConfig();
      this.labels = config.labels;
      this.windowTitle = config.windowTitle;
      document.title = config.windowTitle;
    } catch (err) {
      // Fall through with defaults; the error is shown once the window exists.
      this.store.setState({ error: err.message });
    }

    new Taskbar(this.taskbarEl, { title: this.windowTitle });
    this.guidanceWindow = new GuidanceWindow({ title: this.windowTitle }).mount(this.desktopEl);
    this.store.subscribe((state) => this._render(state));
    this._render(this.store.getState());

    this.api.holdLifecycleConnection();

    try {
      const view = await this.api.createSession();
      this.store.setState({ view, error: null });
    } catch (err) {
      this.store.setState({ error: err.message });
    }
  }

  // --- event dispatch -------------------------------------------------------

  async _dispatch(eventType) {
    const { view, busy } = this.store.getState();
    if (busy || !view) return;

    this.timers.cancelAll();
    this.store.setState({ busy: true, error: null });

    try {
      const next = await this.api.dispatchEvent(view.sessionId, eventType);
      this.store.setState({ view: next, busy: false });
      this._scheduleFollowUps(next);
    } catch (err) {
      this.store.setState({ busy: false, error: err.message });
    }
  }

  _scheduleFollowUps(view) {
    if (view.state === SessionState.AWAITING_SYSTEM_DECISION) {
      this.timers.set(
        'systemPrompt',
        () => this._openSystemPrompt(view.data.prompt),
        view.data.promptDelayMs
      );
    } else if (view.state === SessionState.RECREATION) {
      const recreation = view.data.recreation;
      if (recreation.enabled) {
        this.timers.set(
          'recreation',
          () => this._launchRecreation(recreation),
          recreation.launchDelayMs
        );
      } else {
        this._dispatch(SessionEvent.END_RECREATION);
      }
    }
  }

  async _openSystemPrompt(prompt) {
    const accepted = await ConfirmDialog.open(this.desktopEl, {
      title: this.windowTitle,
      question: prompt.question,
      yesLabel: this.labels.yes,
      noLabel: this.labels.no,
      anchor: this.guidanceWindow.frame.el,
    });
    await this._dispatch(
      accepted ? SessionEvent.ACCEPT_SYSTEM_ACTION : SessionEvent.DECLINE_SYSTEM_ACTION
    );
  }

  _launchRecreation({ rows, cols, mines, resultDelayMs }) {
    if (this.recreationWindow) return;
    const anchor = this.guidanceWindow.frame.el;
    this.recreationWindow = new MinesweeperWindow({
      title: this.labels.recreationTitle,
      rows,
      cols,
      mines,
      resultDelayMs,
      onClose: () => {
        this.recreationWindow = null;
        this._dispatch(SessionEvent.END_RECREATION);
      },
      onFinished: (won) => {
        this.recreationWindow = null;
        this._dispatch(won ? SessionEvent.RECREATION_WON : SessionEvent.RECREATION_LOST);
      },
    }).mount(this.desktopEl, {
      x: anchor.offsetLeft + RECREATION_OFFSET.x,
      y: anchor.offsetTop + anchor.offsetHeight + RECREATION_OFFSET.y,
    });
  }

  // --- rendering ------------------------------------------------------------

  _render({ view, busy, error }) {
    if (!view) {
      this.guidanceWindow.update({
        message: error || CONNECTING_TEXT,
        status: error ? 'Error' : CONNECTING_TEXT,
        buttons: [],
      });
      return;
    }

    const buttons = [];
    if (view.state === SessionState.IDLE) {
      buttons.push({
        label: this.labels.requestGuidance,
        onClick: () => this._dispatch(SessionEvent.REQUEST_GUIDANCE),
      });
    } else if (view.state === SessionState.GUIDANCE_ISSUED) {
      buttons.push({
        label: this.labels.markDone,
        onClick: () => this._dispatch(SessionEvent.MARK_DONE),
      });
    }

    this.guidanceWindow.update({
      message: view.message,
      status: error || view.status,
      link: view.data.link || null,
      disabled: Boolean(busy),
      buttons,
    });
  }
}
