# ADR-0001: Service-authoritative session flow

- Status: Accepted (amended by ADR-0004)
- Date: 2026-10-26
- Supersedes: the interface-side flow used in 0.1.0 - 0.3.x

## Context

The original implementation kept the whole interaction flow in the interface
layer. The backend only produced a recommendation. As steps were added
(completion, the system prompt) the interface accumulated flags such as
`has_answered`, `is_done` and `prompt_shown`, and combinations of them that
should have been impossible were observed in practice.

## Options considered

1. Keep the flow in the interface and add more guards.
2. Model the flow as an explicit state machine in the interface.
3. Model the flow as an explicit state machine in a session service and make
   the interface a renderer of session views.

## Decision

Option 3. The session service holds the session and is the only place
transitions are decided. The interface sends events and renders the result.

A decorator-based wiring approach for the supporting services was tried in
0.5.0 and reverted in 0.5.1 because it obscured the order of construction.
The hand-written container remained.

## Consequences

- Impossible states are rejected with `INVALID_TRANSITION` instead of
  rendering incorrectly.
- The interface layer can be replaced without touching the flow. This was
  put to the test in 1.0.0 (see ADR-0004) and held.
