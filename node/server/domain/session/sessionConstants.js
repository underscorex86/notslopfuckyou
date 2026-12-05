'use strict';

// NOTE: these values exist in three places and must be kept in sync by hand:
//   - app/domain/session/constants.py        (Python runtime)
//   - node/server/domain/session/sessionConstants.js   (this file)
//   - node/client/js/core/constants.js       (served as native ES modules)
// Sharing them would need a build step, which the project does not have.

const SessionState = Object.freeze({
  IDLE: 'IDLE',
  GUIDANCE_ISSUED: 'GUIDANCE_ISSUED',
  AWAITING_SYSTEM_DECISION: 'AWAITING_SYSTEM_DECISION',
  RECREATION: 'RECREATION',
});

const SessionEvent = Object.freeze({
  REQUEST_GUIDANCE: 'REQUEST_GUIDANCE',
  MARK_DONE: 'MARK_DONE',
  ACCEPT_SYSTEM_ACTION: 'ACCEPT_SYSTEM_ACTION',
  DECLINE_SYSTEM_ACTION: 'DECLINE_SYSTEM_ACTION',
  END_RECREATION: 'END_RECREATION',
  RECREATION_WON: 'RECREATION_WON',
  RECREATION_LOST: 'RECREATION_LOST',
});

module.exports = { SessionState, SessionEvent };
