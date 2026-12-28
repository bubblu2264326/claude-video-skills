#!/bin/sh
# Runs the local HyperFrames CLI for kind 3 films (launch / event films), offline, no telemetry, system Chrome.
# Usage: sh "$ENG/hf.sh" <hyperframes command> ...   (run it inside the film's project folder)
#   sh "$ENG/hf.sh" render -q high -w 2 -o out/film.mp4
#   sh "$ENG/hf.sh" snapshot --at 1,3,5      sh "$ENG/hf.sh" check --json
# It never downloads anything: set HYPERFRAMES_BIN to another hyperframes.mjs to use a different install.
export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1
[ -z "$HYPERFRAMES_BROWSER_PATH" ] && [ -x /usr/bin/google-chrome ] && export HYPERFRAMES_BROWSER_PATH=/usr/bin/google-chrome
BIN="${HYPERFRAMES_BIN:-}"
if [ -z "$BIN" ]; then
  for d in "$HOME/Projects/video-editing-tools/hyperframes-0.10.77" "${VIDEO_TOOLS_HOME:-$HOME/.video-tools}/hyperframes"; do
    BIN="$d/node_modules/hyperframes/bin/hyperframes.mjs"; [ -f "$BIN" ] && break
  done
fi
if [ ! -f "$BIN" ]; then
  echo "ERROR: HyperFrames not found at $BIN. Set HYPERFRAMES_BIN, or ask the user before installing it (npm i hyperframes, a download)." >&2
  exit 1
fi
exec node "$BIN" "$@"
