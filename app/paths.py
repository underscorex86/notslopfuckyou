"""Well-known filesystem locations.

These are the only paths the application ever reads, and it only reads them.
"""

from __future__ import annotations

from pathlib import Path

PACKAGE_ROOT = Path(__file__).resolve().parent
PROJECT_ROOT = PACKAGE_ROOT.parent
CONFIG_DIR = PROJECT_ROOT / "config"
# Shared with the Node runtime, which is why it is not inside the package.
LOCALES_DIR = PROJECT_ROOT / "locales"
