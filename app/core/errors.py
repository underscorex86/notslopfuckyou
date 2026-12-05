"""Application error hierarchy.

Every expected failure carries a stable machine-readable ``code``. Anything
that is not an ``AppError`` is a bug.
"""

from __future__ import annotations

from typing import Any, Dict, Optional


class AppError(Exception):
    code = "INTERNAL_ERROR"

    def __init__(self, message: str, details: Optional[Dict[str, Any]] = None) -> None:
        super().__init__(message)
        self.message = message
        self.details = details or {}


class ValidationError(AppError):
    code = "VALIDATION_ERROR"


class SessionNotFoundError(AppError):
    code = "SESSION_NOT_FOUND"

    def __init__(self, session_id: str) -> None:
        super().__init__("Session not found", {"sessionId": session_id})


class InvalidTransitionError(AppError):
    code = "INVALID_TRANSITION"

    def __init__(self, state: str, event_type: str) -> None:
        super().__init__(
            f'Event "{event_type}" is not permitted in state "{state}"',
            {"state": state, "eventType": event_type},
        )


class NoStrategyAvailableError(AppError):
    code = "NO_STRATEGY_AVAILABLE"

    def __init__(self) -> None:
        super().__init__("No recommendation strategy is available")
