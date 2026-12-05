'use strict';

const { SessionState, SessionEvent } = require('./sessionConstants');
const { InvalidTransitionError } = require('../../core/errors');

/**
 * The authoritative interaction flow.
 * Mirrors app/domain/session/state_machine.py.
 *
 *   IDLE --REQUEST_GUIDANCE--> GUIDANCE_ISSUED
 *   GUIDANCE_ISSUED --MARK_DONE--> AWAITING_SYSTEM_DECISION
 *   AWAITING_SYSTEM_DECISION --DECLINE_SYSTEM_ACTION--> IDLE
 *   AWAITING_SYSTEM_DECISION --ACCEPT_SYSTEM_ACTION--> RECREATION
 *   RECREATION --END_RECREATION--> IDLE     (window closed by the user)
 *   RECREATION --RECREATION_WON--> IDLE
 *   RECREATION --RECREATION_LOST--> IDLE
 */
const TRANSITIONS = Object.freeze({
  [SessionState.IDLE]: {
    [SessionEvent.REQUEST_GUIDANCE]: SessionState.GUIDANCE_ISSUED,
  },
  [SessionState.GUIDANCE_ISSUED]: {
    [SessionEvent.MARK_DONE]: SessionState.AWAITING_SYSTEM_DECISION,
  },
  [SessionState.AWAITING_SYSTEM_DECISION]: {
    [SessionEvent.DECLINE_SYSTEM_ACTION]: SessionState.IDLE,
    [SessionEvent.ACCEPT_SYSTEM_ACTION]: SessionState.RECREATION,
  },
  [SessionState.RECREATION]: {
    [SessionEvent.END_RECREATION]: SessionState.IDLE,
    [SessionEvent.RECREATION_WON]: SessionState.IDLE,
    [SessionEvent.RECREATION_LOST]: SessionState.IDLE,
  },
});

class SessionStateMachine {
  get initialState() {
    return SessionState.IDLE;
  }

  /** @returns {string} the next state */
  next(state, eventType) {
    const target = (TRANSITIONS[state] || {})[eventType];
    if (!target) {
      throw new InvalidTransitionError(state, eventType);
    }
    return target;
  }

  allowedEvents(state) {
    return Object.keys(TRANSITIONS[state] || {});
  }

  isKnownEvent(eventType) {
    return Object.values(SessionEvent).includes(eventType);
  }
}

module.exports = { SessionStateMachine, TRANSITIONS };
