"""Selects one recommendation per request using weighted random selection
across all applicable strategies.

History, for context:
  - v1 alternated strictly between outcomes. Users found it predictable.
  - v2 used a two-state Markov chain to avoid long runs of one outcome.
    It was hard to reason about and the tuning never converged.
  - v3 (this one) is plain weighted selection. Long runs are possible and
    that is accepted behaviour.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, List, Optional

from app.core.errors import NoStrategyAvailableError
from app.domain.recommendation.strategies.abstract_strategy import (
    AbstractRecommendationStrategy,
)


@dataclass(frozen=True)
class Recommendation:
    code: str
    text: str
    strategy_id: str


class RecommendationEngine:
    def __init__(self, *, strategy_registry, randomness, event_bus, logger) -> None:
        self._strategy_registry = strategy_registry
        self._randomness = randomness
        self._event_bus = event_bus
        self._logger = logger.getChild("recommendation")

    def recommend(self, context: Optional[Dict[str, Any]] = None) -> Recommendation:
        context = context or {}
        candidates = [
            strategy
            for strategy in self._strategy_registry.get_enabled()
            if strategy.is_applicable(context)
        ]
        if not candidates:
            raise NoStrategyAvailableError()

        selected = self._select(candidates)
        recommendation = Recommendation(
            code=selected.code,
            text=selected.produce(context),
            strategy_id=selected.id,
        )

        self._logger.debug('Selected strategy "%s"', selected.id)
        self._event_bus.publish(
            "recommendation.issued",
            {"sessionId": context.get("session_id"), "code": recommendation.code},
        )
        return recommendation

    def _select(
        self, candidates: List[AbstractRecommendationStrategy]
    ) -> AbstractRecommendationStrategy:
        total_weight = sum(candidate.weight for candidate in candidates)
        roll = self._randomness.next_float() * total_weight
        for candidate in candidates:
            roll -= candidate.weight
            if roll < 0:
                return candidate
        # Floating point edge: roll landed exactly on the upper bound.
        return candidates[-1]
