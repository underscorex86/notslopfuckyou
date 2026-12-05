"""In-memory session store.

Sessions are deliberately not persisted. A file-backed store existed between
0.2.0 and 0.4.0 but there is nothing in a session worth keeping across
restarts, and persisting it raised questions we did not want to answer.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional


@dataclass
class Session:
    id: str
    state: str
    created_at: int
    updated_at: int
    last_recommendation: Optional[Any] = None
    history: List[Dict[str, Any]] = field(default_factory=list)


class SessionRepository:
    def __init__(self, *, clock) -> None:
        self._clock = clock
        self._sessions: Dict[str, Session] = {}

    def create(self, initial_state: str) -> Session:
        now = self._clock.now_ms()
        session = Session(
            id=str(uuid.uuid4()),
            state=initial_state,
            created_at=now,
            updated_at=now,
        )
        self._sessions[session.id] = session
        return session

    def find_by_id(self, session_id: str) -> Optional[Session]:
        return self._sessions.get(session_id)

    def save(self, session: Session) -> Session:
        session.updated_at = self._clock.now_ms()
        self._sessions[session.id] = session
        return session

    def count(self) -> int:
        return len(self._sessions)
