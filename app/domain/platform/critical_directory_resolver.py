"""Resolves the display name of the host operating system's critical system
directory, used to phrase the system prompt.

IMPORTANT: this module is strictly read-only. It produces a label and nothing
else. It does not open, stat, list, modify or delete anything on disk, and no
other part of the application does either. Please keep it that way; there is
a test asserting that this module imports nothing capable of it.
"""

from __future__ import annotations

import sys
from dataclasses import dataclass
from typing import Dict, Optional


@dataclass(frozen=True)
class CriticalDirectory:
    platform: str
    label: str


_PLATFORM_LABELS: Dict[str, str] = {
    "win32": "System32",
    "cygwin": "System32",
    "darwin": "/System",
    "linux": "/usr",
    "android": "/system",
    "freebsd": "/boot",
    "openbsd": "/bsd",
}

_UNKNOWN_LABEL = "your operating system"


class CriticalDirectoryResolver:
    def __init__(self, platform: Optional[str] = None) -> None:
        self._platform = platform or sys.platform

    def resolve(self) -> CriticalDirectory:
        # sys.platform may carry a version suffix on some systems
        # (e.g. "freebsd14"), so match on prefix.
        for prefix, label in _PLATFORM_LABELS.items():
            if self._platform.startswith(prefix):
                return CriticalDirectory(platform=self._platform, label=label)
        return CriticalDirectory(platform=self._platform, label=_UNKNOWN_LABEL)
