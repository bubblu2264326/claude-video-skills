#!/usr/bin/env bash
# One command to install the whole video kit into Claude Code.
#
#   bash install.sh                 everything except your own cloned voice (about 1.5 GB of downloads)
#   bash install.sh --skills-only   only copy the skills, download nothing
#   bash install.sh --with-voice-clone   also set up your own cloned voice (about 5 GB more)
#   bash install.sh --update        also replace skills you already have (old copies are kept in a backup folder)
#
# Skills go to ~/.claude/skills (change with SKILLS_DIR). Tools go to ~/.video-tools (change with VIDEO_TOOLS_HOME).
# It never deletes a skill you already have: without --update it skips it.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
SKILLS_DIR="${SKILLS_DIR:-$HOME/.claude/skills}"
TOOLS="${VIDEO_TOOLS_HOME:-$HOME/.video-tools}"
ONLY=0; CLONE=0; UPDATE=0
for a in "$@"; do case "$a" in
  --skills-only) ONLY=1 ;;
  --with-voice-clone) CLONE=1 ;;
  --update) UPDATE=1 ;;
  -h|--help) sed -n '2,11p' "$0"; exit 0 ;;
  *) echo "Unknown option: $a (try --help)"; exit 1 ;;
esac; done

WARN=()
warn() { WARN+=("$1"); echo "  ! $1"; }
BACKUP="$TOOLS/skills-backup-$(date +%Y%m%d-%H%M%S)"
new=0; kept=0; replaced=0

put() { # put <source folder>
  local src="$1" name dest
  name="$(basename "$src")"; dest="$SKILLS_DIR/$name"
  if [ -e "$dest" ] || [ -L "$dest" ]; then
    if [ "$UPDATE" = 0 ]; then kept=$((kept+1)); return; fi
    mkdir -p "$BACKUP"; mv "$dest" "$BACKUP/"; replaced=$((replaced+1))
  else new=$((new+1)); fi
  cp -R "$src" "$dest"
}

echo "1. Copying skills to $SKILLS_DIR"
mkdir -p "$SKILLS_DIR" "$TOOLS"
for d in "$HERE"/skills/*/ "$HERE"/helpers/*/*/; do put "${d%/}"; done
echo "  $new new, $replaced replaced, $kept already there"

if [ "$ONLY" = 1 ]; then echo "DONE (skills only). Restart Claude Code."; exit 0; fi

miss=0
for c in git node npm ffmpeg curl; do command -v "$c" >/dev/null 2>&1 || { echo "  Missing: $c"; miss=1; }; done
[ "$miss" = 0 ] || { echo "Install the missing programs, then run this again. The skills are already copied."; exit 1; }

echo "2. Walkthrough engine (Remotion, Playwright)"
if [ -d "$SKILLS_DIR/bablu-video-making-skill/engine/node_modules/remotion" ]; then echo "  already there"
else bash "$SKILLS_DIR/bablu-video-making-skill/scripts/setup.sh" || warn "The walkthrough engine did not install."; fi

echo "3. HyperFrames (motion design and launch films)"
if [ -f "$TOOLS/hyperframes/node_modules/hyperframes/bin/hyperframes.mjs" ]; then echo "  already there"
else npm install --prefix "$TOOLS/hyperframes" --no-audit --no-fund hyperframes@0.10.77 || warn "HyperFrames did not install."; fi

echo "4. Remotion's own skills (from Remotion, not copied into this project)"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
if git clone -q --depth 1 https://github.com/remotion-dev/skills "$T/remotion"; then
  for d in "$T"/remotion/skills/*/; do put "${d%/}"; done
else warn "Remotion's skills did not download."; fi

echo "5. HyperFrames sound effects (from HeyGen, not copied into this project)"
SFX="$SKILLS_DIR/media-use/audio/assets/sfx"
if [ -f "$SFX/FILES.txt" ]; then
  while IFS= read -r f; do
    [ -n "$f" ] && [ ! -f "$SFX/$f" ] || continue
    curl -fsSL -o "$SFX/$f.part" "https://raw.githubusercontent.com/heygen-com/hyperframes/main/skills/media-use/audio/assets/sfx/$f" \
      && mv "$SFX/$f.part" "$SFX/$f" || { rm -f "$SFX/$f.part"; warn "Sound effect $f did not download."; }
  done < "$SFX/FILES.txt"
fi

echo "6. Default voice (Kokoro, free, runs on your computer)"
K="$TOOLS/kokoro"; mkdir -p "$K/models"
kpy() { [ -x "$K/.venv/Scripts/python.exe" ] && echo "$K/.venv/Scripts/python.exe" || echo "$K/.venv/bin/python"; }
if [ ! -x "$(kpy)" ]; then
  if command -v uv >/dev/null 2>&1; then uv venv -q --python 3.12 "$K/.venv"
  else python3 -m venv "$K/.venv" 2>/dev/null || python -m venv "$K/.venv"; fi || warn "Could not make a Python environment for the voice."
fi
if ! "$(kpy)" -I -c "import kokoro_onnx, soundfile" >/dev/null 2>&1; then
  if command -v uv >/dev/null 2>&1; then uv pip install -q --python "$(kpy)" kokoro-onnx soundfile
  else "$(kpy)" -I -m pip install -q kokoro-onnx soundfile; fi || warn "The voice packages did not install."
fi
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -f "$K/models/$f" ] && continue
  curl -fL --progress-bar -o "$K/models/$f.part" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f" \
    && mv "$K/models/$f.part" "$K/models/$f" || warn "Voice file $f did not download."
done

if [ "$CLONE" = 1 ]; then
  echo "7. Your own cloned voice (about 5 GB)"
  bash "$SKILLS_DIR/voice-clone/scripts/setup.sh" || warn "Voice cloning did not install."
fi

echo
if [ "${#WARN[@]}" -gt 0 ]; then
  echo "FINISHED WITH PROBLEMS. Run the same command again to retry:"
  printf '  - %s\n' "${WARN[@]}"; exit 1
fi
[ "$replaced" -gt 0 ] && echo "Your old copies are in $BACKUP"
echo "DONE. Restart Claude Code, then ask: make a walkthrough video of <your app>"
