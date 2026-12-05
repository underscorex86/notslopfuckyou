# ADR-0005: Remove the reflection window

- Status: Accepted
- Date: 2026-12-05
- Supersedes: ADR-0003

## Context

ADR-0003 introduced a ten second delay before completion could be reported.
In practice the delay was experienced as the application doing nothing for
ten seconds.

## Decision

Remove the reflection window. "Done" is offered as soon as the
recommendation is shown. The associated configuration keys, the tolerance
handling and the dedicated error type were removed with it.

Whether the recommendation was actually carried out is left to the user.

## Consequences

- One fewer timer in the presenter.
- The `Clock` abstraction is retained; it is still used for session
  timestamps.
