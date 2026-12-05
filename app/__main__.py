"""Process entry point.

Keep this file thin. All wiring lives in ``bootstrap/composition.py`` so the
composition root can be exercised from tests without opening a window.
"""

from __future__ import annotations

import os
import sys

from app.bootstrap.composition import build_container


def main(argv=None) -> int:
    container = build_container(
        argv=sys.argv[1:] if argv is None else argv,
        env=dict(os.environ),
    )

    logger = container.resolve("logger").getChild("bootstrap")

    # Subscribers must be attached before the first event is dispatched,
    # otherwise early domain events are dropped silently.
    container.resolve("audit_subscriber").attach()

    logger.info("Starting application")
    exit_code = container.resolve("desktop_application").run()
    logger.info("Application closed")
    return exit_code


if __name__ == "__main__":
    sys.exit(main())
