'use strict';

/**
 * Tracks whether the application window is still open.
 *
 * The window holds one long-lived connection to the server for as long as it
 * exists. When the last connection has been gone for a grace period, the
 * window is considered closed and the process ends itself.
 *
 * A heartbeat was tried first and rejected: browsers throttle timers in
 * hidden windows to as little as once a minute, so a minimised window looked
 * exactly like a closed one. A connection closing is not subject to that.
 *
 * The grace period exists so that reloading the window does not end the
 * process. The startup timeout covers the case where no window ever opens.
 */
class ClientPresenceMonitor {
  constructor({ logger, graceMs = 3000, startupTimeoutMs = 60000 }) {
    this.logger = logger.child('lifecycle');
    this.graceMs = graceMs;
    this.startupTimeoutMs = startupTimeoutMs;
    this._connections = 0;
    this._timer = null;
    this._onIdle = null;
  }

  /** Begin monitoring. Without this call, connections are only counted. */
  start(onIdle) {
    this._onIdle = onIdle;
    this._arm(this.startupTimeoutMs);
  }

  /** Register a connection held open by a window. */
  attach(res) {
    this._connections += 1;
    this._disarm();
    this.logger.debug(`Window connected (${this._connections} open)`);

    res.on('close', () => {
      this._connections -= 1;
      this.logger.debug(`Window disconnected (${this._connections} open)`);
      if (this._connections === 0) {
        this._arm(this.graceMs);
      }
    });
  }

  get connections() {
    return this._connections;
  }

  _arm(delayMs) {
    if (!this._onIdle) return;
    this._disarm();
    this._timer = setTimeout(() => {
      this._timer = null;
      if (this._connections === 0) {
        this._onIdle();
      }
    }, delayMs);
  }

  _disarm() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  }
}

module.exports = { ClientPresenceMonitor };
