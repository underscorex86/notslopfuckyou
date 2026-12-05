"""Logging setup. Scoped child loggers are obtained with ``getChild``."""

from __future__ import annotations

import logging
import sys

_LEVELS = {
    "debug": logging.DEBUG,
    "info": logging.INFO,
    "warn": logging.WARNING,
    "warning": logging.WARNING,
    "error": logging.ERROR,
    "silent": logging.CRITICAL + 1,
}


def create_logger(level: str = "info") -> logging.Logger:
    logger = logging.getLogger("app")
    logger.setLevel(_LEVELS.get(str(level).lower(), logging.INFO))
    logger.propagate = False

    if not logger.handlers:
        if sys.stderr is None:
            # Windowless interpreters (pythonw) have no standard streams.
            logger.addHandler(logging.NullHandler())
            return logger
        handler = logging.StreamHandler(sys.stderr)
        handler.setFormatter(
            logging.Formatter("%(asctime)s %(levelname)-5s [%(name)s] %(message)s")
        )
        logger.addHandler(handler)

    return logger
