# Claude video skills

Claude Code skills that make narrated product walkthrough videos of web apps, in your own cloned
voice, on a normal laptop, with free tools only.

| Skill | What it does |
|---|---|
| `walkthrough-video` | One `story.json` drives everything: Claude writes the script, records the app in Chrome (Playwright) while your cloned voice is generated, fits clips to the voice, adds exact zooms, on-screen drawings (sketchy or clean, optional pen), module labels, whiteboard scenes, captions, music and sound effects, then renders a draft and a 1080p final with Remotion |
| `voice-clone` | Local voice cloning with Chatterbox TTS (CPU, no training, one 25 s sample), one clip per line, Whisper check for dropped words |

`research/` holds the study notes behind the design (which open-source skills and tools were
compared, what was taken and why).

## Install (Windows, macOS or Linux)

Needs: Node 18+, Python 3, ffmpeg, Google Chrome, Git Bash on Windows.

```bash
git clone <this repo> claude-video-skills
cp -r claude-video-skills/skills/walkthrough-video ~/.claude/skills/
cp -r claude-video-skills/skills/voice-clone ~/.claude/skills/
bash ~/.claude/skills/walkthrough-video/scripts/setup.sh     # ~3 min, npm packages
bash ~/.claude/skills/voice-clone/scripts/setup.sh           # ~20 min, ~5 GB, voice model
```

Restart Claude Code, then run the self test in `skills/walkthrough-video/SKILL.md` (about 6 minutes).
After that, ask Claude: "make a walkthrough video of <app>".

## Rules built in

- Record staging or demo data only. Logins are done by you, once, in a saved Chrome profile; Claude
  never types real passwords.
- No invented numbers or claims; clone only your own voice (or someone who agreed).
- Remotion needs a company licence above 3 people: https://www.remotion.dev/license

## Companion tools (installed separately, 27 Dec 2026)

`walkthrough-video` now plans every video shot by shot (`references/director.md`) and routes each shot to the best
maker. These are not vendored here; install them from their sources (all read before install):

| Tool | Source | Licence | Install to |
|---|---|---|---|
| Remotion official skills (`remotion-*`) | github.com/remotion-dev/skills | see repo | `~/.claude/skills/` |
| video-explainer | github.com/petergyang/video-explainer | MIT | `~/.claude/skills/` |
| cinecode | github.com/sarpstar/cinecode | MIT | `~/.claude/skills/cinecode` (has its own local guard hooks) |
| huashu-motion | github.com/alchaincyf/huashu-motion | MIT | repo in `~/Projects/video-editing-tools/`, skill symlinked |
| video-director | github.com/SallyRS/video-director | MIT | `~/.claude/skills/` |
| effectcraft (vendor skill) | github.com/storytold/effectcraft `.opencode/skills/effectcraft` | Apache-2.0 / MIT | `~/.claude/skills/` |
| motion-art-direction, animation-principles, shot-composition, color-motion, beat-sync-editing, logo-animation, motion-background | github.com/iart-ai/motion-design-skills | MIT | `~/.claude/skills/` |
| auto-editor | PyPI (`uv tool install auto-editor`) | Unlicense | uv tools |
| three.quarks | npm | MIT | `~/Projects/video-editing-tools/libs` |
| Blender 5.3.1 | download.blender.org (checksum verified) | GPL | `~/Projects/video-editing-tools/blender-5.3.1` |

`references/adobe-knowhow/` vendors After Effects guides from scenario-labs/skills and iart-ai/motion-design-skills
(both MIT, licence files included), applied to the ArtCraft apps (EffectCraft = After Effects, FilmCraft = Premiere).
Remotion is free only for organisations of up to 3 people: check its licence before client work.
