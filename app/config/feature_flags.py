"""Static feature flags, read once at startup.

A remote flag provider was prototyped in 0.6.0 and removed again because the
application must work fully offline.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Dict


class FeatureFlagService:
    def __init__(self, flags: Dict[str, bool]) -> None:
        self._flags = dict(flags)

    @classmethod
    def load(cls, config_dir: Path) -> "FeatureFlagService":
        path = config_dir / "feature-flags.json"
        if not path.exists():
            return cls({})
        with path.open("r", encoding="utf-8") as handle:
            return cls(json.load(handle))

    def is_enabled(self, name: str) -> bool:
        return self._flags.get(name) is True

    def all(self) -> Dict[str, bool]:
        return dict(self._flags)
