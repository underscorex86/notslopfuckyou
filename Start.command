#!/bin/sh
# Launcher for macOS, for double-clicking in Finder.
# It runs start.sh from the same folder and does nothing else.

exec sh "$(dirname "$0")/start.sh"
