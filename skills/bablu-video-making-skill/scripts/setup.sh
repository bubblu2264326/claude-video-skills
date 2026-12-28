#!/usr/bin/env bash
# One-time setup of the bablu-video-making-skill engine (formerly walkthrough-video): Node packages (Remotion, Playwright core) inside the skill.
# Needs: Node 18+, ffmpeg on PATH, Google Chrome installed. Voice cloning is set up by the voice-clone skill.
set -euo pipefail
ENG="$(cd "$(dirname "$0")/../engine" && pwd)"
command -v node >/dev/null || { echo "Install Node.js 18+ (winget install OpenJS.NodeJS.LTS)"; exit 1; }
command -v ffmpeg >/dev/null || { echo "Install ffmpeg (winget install Gyan.FFmpeg)"; exit 1; }
cd "$ENG"
npm install --no-audit --no-fund
node -e "import('./lib.mjs').then(m=>console.log('chrome:', m.chromePath()))"
echo "ENGINE SETUP DONE ($ENG)"
