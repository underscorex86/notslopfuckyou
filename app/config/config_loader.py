"""Layered configuration.

Precedence (lowest to highest):
  1. config/default.json
  2. config/local.json        (optional, git-ignored)
  3. environment variables    (APP_LOG_LEVEL, APP_WINDOW_CHROME)
  4. command line arguments   (--log-level=LEVEL, --native-chrome, --classic-chrome)

NOTE: we intentionally do not support YAML. This was discussed at length and
the conclusion was that a YAML parser is a dependency and dependencies are a
liability.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List

_MISSING = object()


class Config:
    def __init__(self, values: Dict[str, Any]) -> None:
        self._values = values

    def get(self, key_path: str, default: Any = None) -> Any:
        """Look up a dot separated key, e.g. ``ui.windowChrome``."""
        node: Any = self._values
        for segment in key_path.split("."):
            if not isinstance(node, dict):
                return default
            node = node.get(segment, _MISSING)
            if node is _MISSING:
                return default
        return node


class ConfigLoader:
    @staticmethod
    def load(config_dir: Path, argv: List[str], env: Dict[str, str]) -> Config:
        defaults = _read_json(config_dir / "default.json", required=True)
        local = _read_json(config_dir / "local.json", required=False)

        merged = deep_merge(defaults, local)
        merged = deep_merge(merged, _from_environment(env))
        merged = deep_merge(merged, _from_arguments(argv))
        return Config(merged)


def _read_json(path: Path, *, required: bool) -> Dict[str, Any]:
    if not path.exists():
        if required:
            raise FileNotFoundError(f"Required configuration file is missing: {path}")
        return {}
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def _from_environment(env: Dict[str, str]) -> Dict[str, Any]:
    out: Dict[str, Any] = {}
    if env.get("APP_LOG_LEVEL"):
        out["logging"] = {"level": env["APP_LOG_LEVEL"]}
    if env.get("APP_WINDOW_CHROME"):
        out["ui"] = {"windowChrome": env["APP_WINDOW_CHROME"]}
    return out


def _from_arguments(argv: List[str]) -> Dict[str, Any]:
    out: Dict[str, Any] = {}
    for arg in argv:
        if arg == "--native-chrome":
            out.setdefault("ui", {})["windowChrome"] = "native"
        elif arg == "--classic-chrome":
            out.setdefault("ui", {})["windowChrome"] = "classic"
        elif arg.startswith("--log-level="):
            out.setdefault("logging", {})["level"] = arg.split("=", 1)[1]
    return out


def deep_merge(base: Dict[str, Any], override: Dict[str, Any]) -> Dict[str, Any]:
    result = dict(base)
    for key, value in (override or {}).items():
        if isinstance(value, dict) and isinstance(result.get(key), dict):
            result[key] = deep_merge(result[key], value)
        else:
            result[key] = value
    return result
