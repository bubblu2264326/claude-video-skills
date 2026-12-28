# Claude video skills

Claude Code skills that make narrated product walkthrough videos of web apps, in a free
local voice or your own cloned voice, on a normal laptop, with free tools only.

| Skill | What it does |
|---|---|
| `bablu-video-making-skill` (formerly walkthrough-video) | One `story.json` drives everything: Claude writes the script, records the app in Chrome (Playwright) while your cloned voice is generated, fits clips to the voice, adds exact zooms, on-screen drawings (sketchy or clean, optional pen), module labels, whiteboard scenes, captions, music and sound effects, then renders a draft and a 1080p final with Remotion |
| `voice-clone` | Local voice cloning with Chatterbox TTS (CPU, no training, one 25 s sample), one clip per line, Whisper check for dropped words |

`research/` holds the study notes behind the design (which open-source skills and tools were
compared, what was taken and why).

## Install (Windows, macOS or Linux)

Needs: Claude Code, Node 18+, Python 3.10+, ffmpeg, Google Chrome and git. On Windows, run this in Git Bash.

```bash
git clone https://github.com/bubblu2264326/claude-video-skills
cd claude-video-skills
bash install.sh
```

That installs all the skills below, the walkthrough engine, HyperFrames, Remotion's own skills and the default
voice. Restart Claude Code, then ask: **"make a walkthrough video of <your app>"**.

| Command | What it does |
|---|---|
| `bash install.sh` | Everything except your own cloned voice (about 1.5 GB of downloads) |
| `bash install.sh --skills-only` | Copies the skills only, downloads nothing |
| `bash install.sh --with-voice-clone` | Also sets up your own cloned voice (about 5 GB more) |
| `bash install.sh --update` | Also replaces skills you already have. Old copies are kept in a backup folder |

Without `--update`, a skill you already have is never touched.

## What you get

**76 kinds of video in 12 families, plus Arabic versions**, listed in
[the video catalogue](skills/bablu-video-making-skill/references/video-catalogue.md): product education, explainers,
launches, events, brand films, people and trust, sales, ads, social, long form, brand assets and 3D, and content
engines. `bablu-video-making-skill` picks the kind, plans it shot by shot and hands each shot to the right helper.

| Category | Helper skills |
|---|---|
| Film direction | `ai-film-director`, `cinematic-director`, `video-director` |
| Launch films | `cinetic-studio`, `remake-video`, `rebuild-video`, `launch-video-direction`, `launch-brief`, `launch-copy`, `launch-references`, `creative-process`, `copy-post-style` |
| Video from code | `hyperframes`, `hyperframes-cli`, `media-use`, `cinecode`, `huashu-motion`, `video-explainer`, `effectcraft` |
| Motion design | `motion-art-direction`, `animation-principles`, `shot-composition`, `color-motion`, `beat-sync-editing`, `logo-animation`, `motion-background` |
| Mockups | `make-video-mockup`, `make-mockup-studio`, `get-device-frames` |
| Sound | `layered-sound`, `sound-breakdown` |
| Research | `watch`, `competitor-audit` |
| Remotion | `remotion-*`, downloaded from Remotion by the installer |

Some helpers need something of your own: the posts.design ones need a posts.design account and connector,
`effectcraft` needs the EffectCraft app, and AI footage needs a paid video generator. Optional extras, not
installed: Blender (hero 3D), `auto-editor`, the other ArtCraft apps.

The helpers were made by other people. Who made each one, and its licence: [THIRD-PARTY.md](THIRD-PARTY.md).

## Rules built in

- Record staging or demo data only. Logins are done by you, once, in a saved Chrome profile; Claude
  never types real passwords.
- No invented numbers or claims; clone only your own voice (or someone who agreed).
- Remotion needs a company licence above 3 people: https://www.remotion.dev/license

## After Effects guides

`references/adobe-knowhow/` vendors After Effects guides from scenario-labs/skills and iart-ai/motion-design-skills
(both MIT, licence files included), applied to the ArtCraft apps (EffectCraft = After Effects, FilmCraft = Premiere).
