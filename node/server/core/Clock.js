'use strict';

/**
 * Time source abstraction. Mirrors app/core/clock.py.
 */
class Clock {
  now() {
    return Date.now();
  }
}

/** Test double. */
class FixedClock extends Clock {
  constructor(start = 0) {
    super();
    this._now = start;
  }

  now() {
    return this._now;
  }

  advance(ms) {
    this._now += ms;
  }
}

module.exports = { Clock, FixedClock };
