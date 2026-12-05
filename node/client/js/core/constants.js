// NOTE: these values exist in three places and must be kept in sync by hand:
//   - app/domain/session/constants.py
//   - node/server/domain/session/sessionConstants.js
//   - node/client/js/core/constants.js   (this file)

export const SessionState = Object.freeze({
  IDLE: 'IDLE',
  GUIDANCE_ISSUED: 'GUIDANCE_ISSUED',
  AWAITING_SYSTEM_DECISION: 'AWAITING_SYSTEM_DECISION',
  RECREATION: 'RECREATION',
});

export const SessionEvent = Object.freeze({
  REQUEST_GUIDANCE: 'REQUEST_GUIDANCE',
  MARK_DONE: 'MARK_DONE',
  ACCEPT_SYSTEM_ACTION: 'ACCEPT_SYSTEM_ACTION',
  DECLINE_SYSTEM_ACTION: 'DECLINE_SYSTEM_ACTION',
  END_RECREATION: 'END_RECREATION',
  RECREATION_WON: 'RECREATION_WON',
  RECREATION_LOST: 'RECREATION_LOST',
});

// Shown only before the server has answered. All other copy comes from the
// server so it is defined once, in the shared locale file.
export const CONNECTING_TEXT = 'Connecting...';
