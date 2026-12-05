# ADR-0006: Dual runtime with launcher negotiation

- Status: Accepted
- Date: 2026-12-05
- Amends: ADR-0004

## Context

ADR-0004 moved the application to Python so it could open real desktop
windows. That made Python a requirement, and a meaningful share of the
intended audience has Node.js installed and Python not. Asking them to
install a language runtime to press one button was judged a barrier.

Separately, starting the application from a `.bat` file left a console
window open for as long as the application ran, which undermined the
appearance of a standalone program.

## Options considered

| Option                               | Outcome                                                    |
| ------------------------------------ | ---------------------------------------------------------- |
| Python only                          | Rejected. Excludes users without Python.                   |
| Node only                            | Rejected. Gives up real desktop windows for everyone.      |
| One runtime, bundled interpreter     | Rejected. That is a binary.                                |
| Shared core, two thin front ends     | Rejected. No language both runtimes can execute.           |
| Two full implementations             | Chosen.                                                    |

## Decision

Maintain two complete implementations of the application, one in Python and
one in Node.js, and let the launcher choose:

1. Python 3 with tkinter available → Python runtime.
2. Otherwise Node.js available → Node runtime.
3. Otherwise an explanatory message.

Python is preferred because it is the only one that can open real windows.

The Node runtime cannot draw windows itself, so it serves a page and shows it
in an installed Chromium-based browser's app mode, which has no tabs or
address bar. If no such browser is found it falls back to the default
browser.

Neither runtime keeps a console window. Python is started with the
windowless interpreter. Node is started with a hidden console and ends
itself when its window closes, detected through a connection the page holds
open. A heartbeat was tried for this first and abandoned: browsers throttle
timers in hidden windows heavily enough that a minimised window was
indistinguishable from a closed one.

## Consequences

- Every behaviour change must be made twice. Parity is maintained by hand
  and checked by two test suites asserting the same strings.
- Configuration and user-facing copy are shared files and cannot drift.
- Session constants now exist in three places.
- The Node runtime opens a local port; the Python runtime does not.
- The Node runtime's appearance includes a drawn desktop and taskbar, since
  it lives inside a single window. The Python runtime does not need them.
- The Windows launcher shows a console for a fraction of a second while it
  detects a runtime. This is inherent to `.bat` files and was accepted.
