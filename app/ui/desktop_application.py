"""Owns the Tk root and the main loop."""

from __future__ import annotations


class DesktopApplication:
    def __init__(self, *, config, logger, messages, session_service) -> None:
        self._config = config
        self._logger = logger.getChild("ui")
        self._root_logger = logger
        self._messages = messages
        self._session_service = session_service

    def run(self) -> int:
        try:
            import tkinter as tk
        except ImportError:
            self._logger.error(
                "tkinter is not available in this Python installation. "
                "On Debian/Ubuntu install it with: sudo apt install python3-tk"
            )
            return 1

        # Imported here because they all depend on tkinter being importable.
        from app.ui.fonts import FontSet
        from app.ui.platform_integration import ensure_taskbar_presence, resolve_native_chrome
        from app.ui.presenter import Presenter
        from app.ui.windows.guidance_window import GuidanceWindow

        try:
            root = tk.Tk()
        except tk.TclError as error:
            self._logger.error("Could not open a window: %s", error)
            return 1

        root.report_callback_exception = self._report_callback_exception

        fonts = FontSet(root)
        native_chrome = resolve_native_chrome(self._config.get("ui.windowChrome", "auto"))
        window_title = self._config.get("ui.windowTitle", "Untitled")

        window = GuidanceWindow(
            root,
            title=window_title,
            fonts=fonts,
            native_chrome=native_chrome,
            on_close=root.destroy,
        )
        presenter = Presenter(
            root=root,
            window=window,
            fonts=fonts,
            native_chrome=native_chrome,
            window_title=window_title,
            session_service=self._session_service,
            messages=self._messages,
            logger=self._root_logger,
        )
        presenter.start()

        # Frameless windows do not receive the system close shortcut.
        root.bind_all("<Alt-F4>", lambda _event: root.destroy())

        window.chrome.center_on_screen()
        if not native_chrome:
            root.after(50, lambda: ensure_taskbar_presence(root))

        root.mainloop()
        return 0

    def _report_callback_exception(self, exc_type, exc_value, exc_traceback) -> None:
        self._logger.error(
            "Unhandled error in interface callback",
            exc_info=(exc_type, exc_value, exc_traceback),
        )
