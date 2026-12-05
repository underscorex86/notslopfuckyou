# ADR-0004: Native desktop window

- Status: Accepted (amended by ADR-0006, which restores the Node implementation as a second runtime)
- Date: 2026-12-05

## Context

Through 0.9.x the interface was a page served by a local HTTP server and
shown in the user's browser. The classic desktop appearance was drawn inside
a browser tab, surrounded by a modern address bar and modern tabs. Feedback
was that this compromised the experience.

## Options considered

| Option                         | Outcome                                                   |
| ------------------------------ | --------------------------------------------------------- |
| Keep the browser client        | Rejected. The surrounding browser cannot be hidden.       |
| Embedded browser shell         | Rejected. Requires shipping a binary runtime.             |
| Platform-specific toolkits     | Rejected. Three implementations of one button.            |
| Python with tkinter            | Chosen. Real windows, standard library only.              |

## Decision

Rewrite the application in Python using tkinter. The domain layer (session
flow, recommendation engine, event bus, container) was ported one to one.
The HTTP server, router, middleware and API client were deleted, since the
interface now calls the session service in-process.

Windows remove the operating system frame and draw their own, so the
appearance does not depend on the host's theme. Frameless windows lose
keyboard focus on macOS, so the system frame is kept there by default
(`ui.windowChrome`).

## Consequences

- The runtime requirement changed from Node.js to Python 3.8+.
- No port is opened and no network stack is involved at any point.
- Frameless windows are hidden from the Windows taskbar by default; this is
  corrected at startup in `platform_integration.py`.
- The decorative taskbar and clock from 0.7.0 were removed. A real desktop
  already has both.
