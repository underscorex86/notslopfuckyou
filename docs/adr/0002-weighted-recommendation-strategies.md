# ADR-0002: Weighted recommendation strategies

- Status: Accepted
- Date: 2026-10-24

## Context

The application has two possible recommendations. How one is chosen went
through three iterations.

| Version | Approach                     | Problem                                             |
| ------- | ---------------------------- | --------------------------------------------------- |
| v1      | Strict alternation           | Predictable after two presses                       |
| v2      | Two-state Markov chain       | Tuning never converged; hard to explain behaviour   |
| v3      | Independent weighted choice  | Long runs of one outcome are possible               |

## Decision

Adopt v3. Each recommendation is a strategy class with a configurable
weight. The engine performs weighted random selection across enabled
strategies using a cryptographically secure random source.

The possibility of long runs was discussed at length. The conclusion was
that a run of identical recommendations is a legitimate outcome and that
suppressing it would make the recommendations less honest.

## Consequences

- Adding a third recommendation is a new class, a catalog entry and a config
  entry. No engine changes.
- Weights can be tuned in `config/local.json` without touching code.
- The Markov implementation was deleted rather than kept behind a flag.
