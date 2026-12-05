# ADR-0003: Ten second reflection window

- Status: Superseded by ADR-0005
- Date: 2026-10-22

## Context

After a recommendation is shown, the user can report that they are done.
Offering this immediately made it possible to report completion faster than
the recommendation could plausibly have been carried out.

## Options considered

| Window | Notes                                                        |
| ------ | ------------------------------------------------------------ |
| None   | Original behaviour. Completion reports were not credible.    |
| 5 s    | Too short for either recommendation.                         |
| 10 s   | Sufficient for a glass of water. Chosen.                     |
| 30 s   | Users assumed the application had frozen.                    |

## Decision

The "Done" control appears ten seconds after the recommendation, and early
completion is rejected independently of the interface.

## Consequences

- Time is injected through a `Clock` abstraction so the rule can be tested
  without waiting.
