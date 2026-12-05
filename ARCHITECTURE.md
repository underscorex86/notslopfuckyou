# Architecture

This document describes how the application is put together and why.

## Overview

The application exists twice: once in Python (`app/`) and once in Node.js
(`node/`). The two runtimes implement the same domain, read the same
configuration and locale files, and are expected to be indistinguishable in
behaviour. The launcher chooses one at start-up (see ADR-0006).

```
                         Start.bat / start.sh / Start.command
                                        │
                 Python 3 + tkinter? ───┴─── otherwise Node.js?
                          │                         │
 ┌────────────────────────┴───────┐   ┌─────────────┴──────────────────────┐
 │ app/  (Python runtime)         │   │ node/  (Node runtime)              │
 │                                │   │                                    │
 │ ui/        tkinter windows     │   │ client/    page in an app window   │
 │   Presenter                    │   │   AppController                    │
 │      │ in-process calls        │   │      │ JSON over HTTP (/api/v1)    │
 │ domain/                        │   │ server/http, server/controllers    │
 │   SessionService               │   │ server/domain                      │
 │   SessionStateMachine          │   │   SessionService                   │
 │   RecommendationEngine         │   │   SessionStateMachine              │
 │   CriticalDirectoryResolver    │   │   RecommendationEngine             │
 │ core/, config/, i18n/,         │   │   CriticalDirectoryResolver        │
 │ bootstrap/ (Container)         │   │ server/core, config, i18n,         │
 │                                │   │ bootstrap (Container), lifecycle   │
 └───────────────┬────────────────┘   └───────────────┬────────────────────┘
                 │                                    │
                 └──────── config/*.json ─────────────┘
                 └──────── locales/*.json ────────────┘
```

## Runtime comparison

| Concern             | Python runtime                         | Node runtime                                   |
| ------------------- | -------------------------------------- | ---------------------------------------------- |
| Windows             | Real desktop windows (tkinter)         | Windows drawn inside one app-mode browser window |
| Interface → domain  | Direct method calls                    | HTTP on `127.0.0.1`                            |
| Window frame        | Removed and redrawn (`classic`)        | Drawn in the page                              |
| Taskbar and clock   | The operating system's                 | Drawn in the page                              |
| Process ends when   | Main window is closed                  | Window's lifecycle connection closes           |
| Console window      | None (`pythonw`)                       | None (hidden)                                  |

## Session flow

The session service owns the flow in both runtimes. The interface sends
events and renders the returned view.

```
            REQUEST_GUIDANCE                    MARK_DONE
   IDLE ───────────────────> GUIDANCE_ISSUED ─────────────> AWAITING_SYSTEM_DECISION
    ▲                                                          │              │
    │                  DECLINE_SYSTEM_ACTION                   │              │ ACCEPT_SYSTEM_ACTION
    ├──────────────────────────────────────────────────────────┘              ▼
    │       END_RECREATION | RECREATION_WON | RECREATION_LOST            RECREATION
    └─────────────────────────────────────────────────────────────────────────┘
```

`RECREATION_WON` returns to `IDLE` with a message and a link in the view
data. `RECREATION_LOST` and `END_RECREATION` return to `IDLE` with nothing.

## Keeping the runtimes in sync

There is no shared code between the runtimes and no code generation. Parity
is maintained by hand:

- Every module in one runtime names its counterpart in a header comment.
- Session states and events are defined in three files (Python, Node server,
  Node client) which reference each other.
- User-facing copy and configuration are shared files, so they cannot drift.
- Both test suites assert the same flow with the same expected strings.

## Node runtime lifecycle

The Node process is started with a hidden console, so it must end itself.
The page holds a server-sent event stream open (`GET /api/v1/lifecycle`).
`ClientPresenceMonitor` counts those streams; when the count has been zero
for a grace period, the process exits. The grace period lets the window be
reloaded. A start-up timeout covers the case where no window ever opens.

## Adding a recommendation strategy

1. Create the strategy class in **both**
   `app/domain/recommendation/strategies` and
   `node/server/domain/recommendation/strategies`.
2. Add its copy to `locales/en.json`.
3. Add its `enabled` / `weight` entry under `guidance.strategies` in `config/default.json`.
4. Register it in **both** `app/bootstrap/composition.py` and
   `node/server/bootstrap/registerServices.js`.
5. Add a test to **both** suites.

## Non-goals

- Persistence. Sessions live in memory and are meant to.
- A build step or any third-party package, in either language.
- Any interaction with the host filesystem beyond reading this project's own
  files and checking for an installed browser.
- Outbound network access of any kind.
