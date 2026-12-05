from __future__ import annotations

from app.domain.recommendation.strategies.abstract_strategy import (
    AbstractRecommendationStrategy,
)


class HydrationStrategy(AbstractRecommendationStrategy):
    """Recommends hydration."""

    @property
    def id(self) -> str:
        return "hydration"

    @property
    def code(self) -> str:
        return "HYDRATE"

    @property
    def message_key(self) -> str:
        return "guidance.hydration"
