#!/usr/bin/env bash
# One-time install of the voice-clone engine (Chatterbox TTS) into VOICE_CLONE_HOME.
# Everything (Python 3.11, venv, pip cache, model weights) stays inside that folder.
# Usage: bash setup.sh [HOME_DIR]     default: $VOICE_CLONE_HOME, else E:/Projects/voice-cloning, else ~/voice-cloning
set -euo pipefail

HOME_DIR="${1:-${VOICE_CLONE_HOME:-}}"
if [ -z "$HOME_DIR" ]; then
  if [ -d /e/Projects ] || [ -d E:/Projects ]; then HOME_DIR="E:/Projects/voice-cloning"; else HOME_DIR="$HOME/voice-cloning"; fi
fi
mkdir -p "$HOME_DIR/output"
cd "$HOME_DIR"
echo "VOICE_CLONE_HOME=$HOME_DIR"

if ! command -v uv >/dev/null 2>&1; then
  echo "uv not found, installing it (small Python tool manager)"
  if command -v winget >/dev/null 2>&1; then winget install --id astral-sh.uv -e --silent || true
  else curl -LsSf https://astral.sh/uv/install.sh | sh; fi
  export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"
  command -v uv >/dev/null 2>&1 || { echo "Install uv manually: https://docs.astral.sh/uv/ then rerun"; exit 1; }
fi
command -v ffmpeg >/dev/null 2>&1 || echo "WARN: ffmpeg not found. Needed only for make_sample.sh and video muxing (winget install Gyan.FFmpeg)."

export UV_CACHE_DIR="$HOME_DIR/.cache/uv" UV_PYTHON_INSTALL_DIR="$HOME_DIR/.python"
[ -d .venv ] || uv venv --python 3.11 .venv
PY=".venv/Scripts/python.exe"; [ -x "$PY" ] || PY=".venv/bin/python"
# setuptools<81: the watermark lib (perth) still imports pkg_resources
# faster-whisper: speak.py listens to each clip to catch missing words
uv pip install --python "$PY" chatterbox-tts "setuptools<81" faster-whisper

echo "Downloading model weights (~3 GB, first time only)"
HF_HOME="$HOME_DIR/.cache/huggingface" "$PY" -I -c "from chatterbox.tts import ChatterboxTTS; ChatterboxTTS.from_pretrained(device='cpu'); print('model ok')"
du -sh "$HOME_DIR" 2>/dev/null || true
echo "SETUP DONE. Python: $HOME_DIR/$PY"
