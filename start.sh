#!/usr/bin/env sh
# Launcher for Linux and macOS.
#
# What this file does, in order:
#   1. switches to the folder it lives in
#   2. if Python 3 with tkinter is installed, starts "python3 -m app"
#   3. otherwise, if Node.js is installed, starts "node node/server/index.js"
#   4. otherwise, says what is missing
#
# The application is started in the background and detached from this
# terminal, so the terminal can be closed. Nothing is downloaded or
# installed. There are no dependencies.
#
# To force a runtime:  APP_RUNTIME=python sh start.sh   or   APP_RUNTIME=node sh start.sh

cd "$(dirname "$0")" || exit 1

if [ "$APP_RUNTIME" != "node" ]; then
  for candidate in python3 python; do
    if command -v "$candidate" >/dev/null 2>&1 &&
      "$candidate" -c "import sys, tkinter; sys.exit(0 if sys.version_info[0] == 3 else 1)" >/dev/null 2>&1; then
      nohup "$candidate" -m app "$@" >/dev/null 2>&1 &
      exit 0
    fi
  done
fi

if [ "$APP_RUNTIME" != "python" ] && command -v node >/dev/null 2>&1; then
  nohup node node/server/index.js "$@" >/dev/null 2>&1 &
  exit 0
fi

echo "Neither Python 3 (with tkinter) nor Node.js was found on this system."
echo
echo "Install either one and try again:"
echo "  Python 3.8 or newer   https://www.python.org/"
echo "                        (Debian/Ubuntu also need: sudo apt install python3-tk)"
echo "  Node.js 18 or newer   https://nodejs.org/"
exit 1
