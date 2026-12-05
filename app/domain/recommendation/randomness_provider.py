"""Source of uniformly distributed floats in [0, 1).

The default pseudo-random generator was used until 0.3.2. It was replaced
with the operating system's CSPRNG after concerns were raised that guidance
outcomes could, in principle, be predicted by an observer. The cost is
negligible.
"""

from __future__ import annotations

import secrets


class RandomnessProvider:
    def __init__(self) -> None:
        self._source = secrets.SystemRandom()

    def next_float(self) -> float:
        return self._source.random()
