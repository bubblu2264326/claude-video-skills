#!/usr/bin/env bash
# Cut a clean voice sample from any video or audio file.
# Usage: bash make_sample.sh INPUT START_SECONDS [DURATION_SECONDS=25] [OUT=$VOICE_CLONE_HOME/my-voice.wav]
set -euo pipefail
IN="$1"; START="$2"; DUR="${3:-25}"
HOME_DIR="${VOICE_CLONE_HOME:-E:/Projects/voice-cloning}"
OUT="${4:-$HOME_DIR/my-voice.wav}"
[ -f "$OUT" ] && cp "$OUT" "${OUT%.wav}.bak.wav" && echo "old sample kept as ${OUT%.wav}.bak.wav"
ffmpeg -v error -y -ss "$START" -t "$DUR" -i "$IN" -vn -ac 1 -ar 24000 -af "highpass=f=80,loudnorm" "$OUT"
echo "sample -> $OUT ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT")s)"
