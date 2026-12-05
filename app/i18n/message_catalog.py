"""User-facing copy lives in locale files, never in code.

Only "en" ships today. Lookups fall back to "en" so partially translated
locales degrade gracefully.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Dict

_PLACEHOLDER = re.compile(r"\{(\w+)\}")


class MessageCatalog:
    def __init__(self, locale: str, messages: Dict[str, str], fallback: Dict[str, str]) -> None:
        self.locale = locale
        self._messages = messages
        self._fallback = fallback

    @classmethod
    def load(cls, locales_dir: Path, locale: str = "en") -> "MessageCatalog":
        fallback = _read(locales_dir / "en.json")
        messages = _read(locales_dir / f"{locale}.json") or fallback
        return cls(locale, messages, fallback)

    def format(self, key: str, **params: str) -> str:
        template = self._messages.get(key, self._fallback.get(key))
        if template is None:
            return key
        return _PLACEHOLDER.sub(
            lambda match: str(params.get(match.group(1), match.group(0))),
            template,
        )


def _read(path: Path) -> Dict[str, str]:
    if not path.exists():
        return {}
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)
