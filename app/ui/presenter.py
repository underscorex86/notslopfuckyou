"""Interface orchestrator.

Responsibilities:
  - forward user intent to the session service as session events
  - schedule the timed follow-ups each session view asks for
  - project the current session view onto the guidance window

It does not decide what happens next; the session view does.
"""

from __future__ import annotations

import webbrowser

from app.core.errors import AppError
from app.domain.session.constants import SessionEvent, SessionState
from app.ui.timer_registry import TimerRegistry
from app.ui.windows.confirm_dialog import ConfirmDialog
from app.ui.windows.minesweeper_window import MinesweeperWindow

_STATUS_KEYS = {
    SessionState.IDLE: "status.idle",
    SessionState.GUIDANCE_ISSUED: "status.guidanceIssued",
    SessionState.AWAITING_SYSTEM_DECISION: "status.awaitingSystemDecision",
    SessionState.RECREATION: "status.recreation",
}

# Offsets that cascade secondary windows off the main one.
_DIALOG_OFFSET = (30, 78)
_RECREATION_OFFSET = (60, 16)


class Presenter:
    def __init__(
        self,
        *,
        root,
        window,
        fonts,
        native_chrome: bool,
        window_title: str,
        session_service,
        messages,
        logger,
    ) -> None:
        self._root = root
        self._window = window
        self._fonts = fonts
        self._native_chrome = native_chrome
        self._window_title = window_title
        self._session_service = session_service
        self._messages = messages
        self._logger = logger.getChild("presenter")
        self._timers = TimerRegistry(root)
        self._view = None
        self._recreation_window = None

    def start(self) -> None:
        self._view = self._session_service.create_session()
        self._render()

    # --- event dispatch -------------------------------------------------------

    def _dispatch(self, event_type: str) -> None:
        self._timers.cancel_all()
        try:
            self._view = self._session_service.dispatch(self._view.session_id, event_type)
        except AppError as error:
            self._logger.warning("%s: %s", error.code, error.message)
            return
        self._render()
        self._schedule_follow_ups()

    def _schedule_follow_ups(self) -> None:
        view = self._view

        if view.state == SessionState.AWAITING_SYSTEM_DECISION:
            self._timers.set(
                "systemPrompt",
                lambda: self._open_system_prompt(view.data["prompt"]),
                view.data["promptDelayMs"],
            )
        elif view.state == SessionState.RECREATION:
            recreation = view.data["recreation"]
            if recreation["enabled"]:
                self._timers.set(
                    "recreation",
                    lambda: self._launch_recreation(recreation),
                    recreation["launchDelayMs"],
                )
            else:
                self._dispatch(SessionEvent.END_RECREATION)

    def _open_system_prompt(self, prompt) -> None:
        ConfirmDialog(
            self._root,
            title=self._window_title,
            question=prompt["question"],
            yes_label=self._messages.format("action.yes"),
            no_label=self._messages.format("action.no"),
            fonts=self._fonts,
            native_chrome=self._native_chrome,
            position=(
                self._root.winfo_x() + _DIALOG_OFFSET[0],
                self._root.winfo_y() + _DIALOG_OFFSET[1],
            ),
            on_answer=lambda accepted: self._dispatch(
                SessionEvent.ACCEPT_SYSTEM_ACTION
                if accepted
                else SessionEvent.DECLINE_SYSTEM_ACTION
            ),
        )

    def _launch_recreation(self, recreation) -> None:
        if self._recreation_window is not None:
            return
        self._recreation_window = MinesweeperWindow(
            self._root,
            title=self._messages.format("recreation.title"),
            rows=recreation["rows"],
            cols=recreation["cols"],
            mines=recreation["mines"],
            fonts=self._fonts,
            native_chrome=self._native_chrome,
            position=(
                self._root.winfo_x() + _RECREATION_OFFSET[0],
                self._root.winfo_y() + self._root.winfo_height() + _RECREATION_OFFSET[1],
            ),
            result_delay_ms=recreation["resultDelayMs"],
            on_close=self._on_recreation_closed,
            on_finished=self._on_recreation_finished,
        )

    def _on_recreation_closed(self) -> None:
        self._recreation_window = None
        self._dispatch(SessionEvent.END_RECREATION)

    def _on_recreation_finished(self, won: bool) -> None:
        self._recreation_window = None
        self._dispatch(SessionEvent.RECREATION_WON if won else SessionEvent.RECREATION_LOST)

    def _open_link(self, url: str) -> None:
        # Hands the address to the user's default browser. The application
        # itself never makes a network request.
        try:
            webbrowser.open(url)
        except webbrowser.Error as error:
            self._logger.warning("Could not open the link: %s", error)

    # --- rendering ------------------------------------------------------------

    def _render(self) -> None:
        view = self._view
        buttons = []

        if view.state == SessionState.IDLE:
            buttons.append(
                (
                    self._messages.format("action.requestGuidance"),
                    lambda: self._dispatch(SessionEvent.REQUEST_GUIDANCE),
                )
            )
        elif view.state == SessionState.GUIDANCE_ISSUED:
            buttons.append(
                (
                    self._messages.format("action.markDone"),
                    lambda: self._dispatch(SessionEvent.MARK_DONE),
                )
            )

        self._window.update(
            message=view.message or self._messages.format("idle.message"),
            status=self._messages.format(_STATUS_KEYS[view.state]),
            buttons=buttons,
            link=view.data.get("link"),
            on_link=self._open_link,
        )
