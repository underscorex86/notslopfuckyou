/**
 * Minimal observable state container.
 *
 * State is replaced, never mutated. Subscribers are notified synchronously
 * after every change with the new and previous state.
 */
export class Store {
  constructor(initialState = {}) {
    this._state = Object.freeze({ ...initialState });
    this._subscribers = new Set();
  }

  getState() {
    return this._state;
  }

  setState(patch) {
    const previous = this._state;
    this._state = Object.freeze({ ...previous, ...patch });
    for (const subscriber of this._subscribers) {
      subscriber(this._state, previous);
    }
  }

  subscribe(subscriber) {
    this._subscribers.add(subscriber);
    return () => this._subscribers.delete(subscriber);
  }
}
