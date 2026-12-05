/**
 * Named one-shot timers. Mirrors app/ui/timer_registry.py.
 *
 * Every delayed step in the flow goes through here so that a state change
 * can cancel all pending follow-ups in one call.
 */
export class TimerRegistry {
  constructor() {
    this._timers = new Map();
  }

  set(name, callback, delayMs) {
    this.cancel(name);
    const handle = setTimeout(() => {
      this._timers.delete(name);
      callback();
    }, delayMs);
    this._timers.set(name, handle);
  }

  cancel(name) {
    if (this._timers.has(name)) {
      clearTimeout(this._timers.get(name));
      this._timers.delete(name);
    }
  }

  cancelAll() {
    for (const handle of this._timers.values()) {
      clearTimeout(handle);
    }
    this._timers.clear();
  }
}
