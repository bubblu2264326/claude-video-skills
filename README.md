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
