from __future__ import annotations

import logging
import unittest

from app.core.errors import NoStrategyAvailableError
from app.core.event_bus import EventBus
from app.domain.recommendation.recommendation_engine import RecommendationEngine
from app.domain.recommendation.strategies.hydration_strategy import HydrationStrategy
from app.domain.recommendation.strategies.self_directed_strategy import SelfDirectedStrategy
from app.domain.recommendation.strategy_registry import StrategyRegistry
from app.i18n.message_catalog import MessageCatalog
from app.paths import LOCALES_DIR


class _FixedRandomness:
    def __init__(self, roll: float) -> None:
        self._roll = roll

    def next_float(self) -> float:
        return self._roll


def _build_engine(roll: float, hydration: float = 0.5, self_directed: float = 0.5):
    messages = MessageCatalog.load(LOCALES_DIR, "en")
    registry = StrategyRegistry()
    registry.register(HydrationStrategy(messages, weight=hydration))
    registry.register(SelfDirectedStrategy(messages, weight=self_directed))
    return RecommendationEngine(
        strategy_registry=registry,
        randomness=_FixedRandomness(roll),
        event_bus=EventBus(),
        logger=logging.getLogger("test"),
    )


class RecommendationEngineTest(unittest.TestCase):
    def test_low_roll_selects_hydration(self):
        result = _build_engine(0.1).recommend()
        self.assertEqual(result.code, "HYDRATE")
        self.assertEqual(result.text, "Drink water.")

    def test_high_roll_selects_self_directed(self):
        self.assertEqual(_build_engine(0.9).recommend().code, "SELF_DIRECTED")

    def test_zero_weight_strategy_is_never_selected(self):
        engine = _build_engine(0.1, hydration=0, self_directed=1)
        self.assertEqual(engine.recommend().code, "SELF_DIRECTED")

    def test_raises_when_no_strategy_is_available(self):
        engine = _build_engine(0.5, hydration=0, self_directed=0)
        with self.assertRaises(NoStrategyAvailableError):
            engine.recommend()


if __name__ == "__main__":
    unittest.main()
