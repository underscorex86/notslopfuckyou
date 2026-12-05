"""Base class for recommendation strategies.

A strategy encapsulates one possible piece of guidance. Subclasses provide
``id``, ``code`` and ``message_key``. The base class handles weighting and
message resolution so concrete strategies stay declarative.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any, Dict


class AbstractRecommendationStrategy(ABC):
    def __init__(self, messages, enabled: bool = True, weight: float = 1.0) -> None:
        self._messages = messages
        self.enabled = enabled is not False
        self.weight = float(weight)

    @property
    @abstractmethod
    def id(self) -> str:
        """Unique strategy id."""

    @property
    @abstractmethod
    def code(self) -> str:
        """Stable outcome code."""

    @property
    @abstractmethod
    def message_key(self) -> str:
        """Key into the message catalog."""

    def is_applicable(self, context: Dict[str, Any]) -> bool:
        """Hook for context-sensitive strategies.

        All current strategies are always applicable.
        """
        return True

    def produce(self, context: Dict[str, Any]) -> str:
        return self._messages.format(self.message_key)
