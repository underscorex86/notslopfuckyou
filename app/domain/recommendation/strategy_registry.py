"""Holds all known recommendation strategies, keyed by id."""

from __future__ import annotations

from typing import Dict, List, Optional

from app.domain.recommendation.strategies.abstract_strategy import (
    AbstractRecommendationStrategy,
)


class StrategyRegistry:
    def __init__(self) -> None:
        self._strategies: Dict[str, AbstractRecommendationStrategy] = {}

    def register(self, strategy: AbstractRecommendationStrategy) -> "StrategyRegistry":
        if not isinstance(strategy, AbstractRecommendationStrategy):
            raise TypeError("Strategy must extend AbstractRecommendationStrategy")
        if strategy.id in self._strategies:
            raise ValueError(f'Strategy "{strategy.id}" is already registered')
        self._strategies[strategy.id] = strategy
        return self

    def get(self, strategy_id: str) -> Optional[AbstractRecommendationStrategy]:
        return self._strategies.get(strategy_id)

    def get_enabled(self) -> List[AbstractRecommendationStrategy]:
        """Strategies that are enabled and carry a positive weight."""
        return [s for s in self._strategies.values() if s.enabled and s.weight > 0]
