#!/bin/sh
# What this machine can do, before a video is planned: CPU, GPU, free RAM and disk, and which makers are installed.
# The director plan uses it to choose a maker per shot and to say honestly how long a render will take.
# Usage: sh "$ENG/pc-check.sh"
echo "== machine"
if command -v lscpu >/dev/null 2>&1; then
  lscpu | sed -n 's/^Model name: *//p' | head -1 | sed 's/^/cpu: /'
  echo "threads: $(nproc 2>/dev/null)"
fi
if command -v lspci >/dev/null 2>&1; then
  lspci | grep -iE "vga|3d|display" | sed 's/^.*: /gpu: /'
fi
command -v nvidia-smi >/dev/null 2>&1 && nvidia-smi --query-gpu=name,memory.total --format=csv,noheader | sed 's/^/cuda gpu: /'
free -g 2>/dev/null | awk '/^Mem:/{print "ram: " $2 " GB total, " $7 " GB available"}'
df -h "$HOME" 2>/dev/null | awk 'NR==2{print "disk free (home): " $4}'
df -h /tmp 2>/dev/null | awk 'NR==2{print "disk free (/tmp): " $4 "  (keep renders and TMPDIR off /tmp when this is small)"}'

echo "== makers"
have() { if eval "$2" >/dev/null 2>&1; then echo "yes  $1"; else echo "no   $1"; fi; }
T="$HOME/Projects/video-editing-tools"
S="$HOME/.claude/skills"
have "ffmpeg" "command -v ffmpeg"
have "google-chrome (record.mjs, HyperFrames)" "command -v google-chrome || command -v google-chrome-stable"
have "remotion engine (this skill)" "test -d \"$S/bablu-video-making-skill/engine/node_modules/remotion\""
have "hyperframes (engine/hf.sh)" "sh \"$S/bablu-video-making-skill/engine/hf.sh\" --version"
have "blender" "test -x \"$T/blender-5.3.1/blender\" || command -v blender"
have "auto-editor" "command -v auto-editor"
have "three.quarks (particles)" "test -d \"$T/libs/node_modules/three.quarks\""
have "huashu-motion (om)" "test -x \"$S/huashu-motion/bin/om\""
for s in cinecode video-explainer cinetic-studio ai-film-director cinematic-director remake-video rebuild-video make-video-mockup layered-sound voice-clone hyperframes remotion-best-practices; do
  have "skill $s" "test -f \"$S/$s/SKILL.md\""
done
echo "ArtCraft apps (EffectCraft, FilmCraft, AniCraft, SoundCraft, VectorCraft, PhotoCraft): check their MCP tools in the session (a get_project / doc_inspect call answers in a second)."
echo "Cloud makers (HeyGen, Higgsfield, fal): only when the user has connected and approved them."
