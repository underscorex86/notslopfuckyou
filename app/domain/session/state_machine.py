"""The authoritative interaction flow.

  IDLE --REQUEST_GUIDANCE--> GUIDANCE_ISSUED
  GUIDANCE_ISSUED --MARK_DONE--> AWAITING_SYSTEM_DECISION
  AWAITING_SYSTEM_DECISION --DECLINE_SYSTEM_ACTION--> IDLE
  AWAITING_SYSTEM_DECISION --ACCEPT_SYSTEM_ACTION--> RECREATION
  RECREATION --END_RECREATION--> IDLE     (window closed by the user)
  RECREATION --RECREATION_WON--> IDLE
  RECREATION --RECREATION_LOST--> IDLE

The machine is a pure lookup table. Side effects live in SessionService.
"""

from __future__ import annotations

from typing import Dict, List

from app.core.errors import InvalidTransitionError
from app.domain.session.constants import SessionEvent, SessionState

TRANSITIONS: Dict[str, Dict[str, str]] = {
    SessionState.IDLE: {
        SessionEvent.REQUEST_GUIDANCE: SessionState.GUIDANCE_ISSUED,
    },
    SessionState.GUIDANCE_ISSUED: {
        SessionEvent.MARK_DONE: SessionState.AWAITING_SYSTEM_DECISION,
    },
    SessionState.AWAITING_SYSTEM_DECISION: {
        SessionEvent.DECLINE_SYSTEM_ACTION: SessionState.IDLE,
        SessionEvent.ACCEPT_SYSTEM_ACTION: SessionState.RECREATION,
    },
    SessionState.RECREATION: {
        SessionEvent.END_RECREATION: SessionState.IDLE,
        SessionEvent.RECREATION_WON: SessionState.IDLE,
        SessionEvent.RECREATION_LOST: SessionState.IDLE,
    },
}


class SessionStateMachine:
    @property
    def initial_state(self) -> str:
        return SessionState.IDLE

    def next(self, state: str, event_type: str) -> str:
        target = TRANSITIONS.get(state, {}).get(event_type)
        if target is None:
            raise InvalidTransitionError(state, event_type)
        return target

    def allowed_events(self, state: str) -> List[str]:
        return list(TRANSITIONS.get(state, {}).keys())

    def is_known_event(self, event_type: str) -> bool:
        return event_type in SessionEvent.ALL
