from __future__ import annotations

from app.domain.recommendation.strategies.abstract_strategy import (
    AbstractRecommendationStrategy,
)


class SelfDirectedStrategy(AbstractRecommendationStrategy):
    """Recommends a self-directed activity."""

    @property
    def id(self) -> str:
        return "selfDirected"

    @property
    def code(self) -> str:
        return "SELF_DIRECTED"

    @property
    def message_key(self) -> str:
        return "guidance.selfDirected"
