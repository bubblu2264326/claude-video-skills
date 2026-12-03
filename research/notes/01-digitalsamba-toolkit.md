# 01: digitalsamba/claude-code-video-toolkit (now "agent-video-toolkit")

Studied 2026-12-03, read only (nothing installed or run). Root: `repos/digitalsamba_claude-code-video-toolkit` (1,459 files).
Verdict up front: **MIT, worth copying from.** The best parts are the timing and voice QC (`pacing.py`, `pick_takes.py`, `voice_prosody.py`, `cues.ts`, `captions.py` script alignment), the `Stage` + `Cursor` components, and the cursor/ripple injection for Playwright. The voice cloning is **cloud only** (Qwen3-TTS on Modal/RunPod), so we skip that engine and plug Chatterbox in behind the same interface.

## 1. Structure

| Path | What it does |
|---|---|
| `CLAUDE.md` | Workflow rules, a table that says which doc to read for each tool, a 13-step pipeline |
| `_internal/toolkit-registry.json` | Machine-readable list of every skill, tool, template and component, with options |
| `.claude/commands/video.md` | Lists, resumes or creates a project. Picks template and brand, plans scenes, writes `project.json` and a CLAUDE.md for the project |
| `commands/record-demo.md` | Guided Playwright recording (interactive or scripted) |
| `commands/voice-clone.md` | Records a reference clip, checks it, tests the clone, saves it to `brands/<b>/voice.json` |
| `commands/generate-voiceover.md` | Voices each scene through `tools/voiceover.py` |
| `commands/scene-review.md` | Reviews each scene in Remotion Studio before voicing |
| `commands/design.md` | Sets the design direction (`design.md`) and critiques the render |
| `commands/brand.md` | Lists, edits or creates brand profiles |
| `commands/redub.md` / `thumbnail.md` / `publish.md` | Swap the voice / Ideogram thumbnail / YouTube upload |
| `commands/setup`, `versions`, `skills`, `template`, `contribute` | Setup, version checks, skill list, template list, PR helper |
| `skills/playwright-recording/` | Recording patterns, cursor CSS, cookie banners, scaling the window on a laptop |
| `skills/synthetic-ui-demo/` | Rebuilds app screens as React and drives them with a scripted cursor and camera instead of a screen recording |
| `skills/remotion/` (+`components.md`, `motion-craft.md`) | Toolkit conventions and components |
| `skills/remotion-official/` | Copy of the upstream remotion-dev/skills, kept in sync by CI |
| `skills/ffmpeg`, `moviepy` | Recipes |
| `skills/video-design/` | Colour by act, type scale, `design.md` handoff, contact-sheet critique |
| `skills/elevenlabs`, `acestep`, `ltx2`, `ideogram4`, `qwen-edit`, `runpod`, `blender`, `parody-short`, `youtube-stats` | Paid or GPU providers and niche formats |
| `skills/video-toolkit/SKILL.md` | Skill usable by any agent: brief in, MP4 out (`video_job.py`) |
| `tools/voiceover.py` | TTS front end: `--provider elevenlabs/qwen3/60db`, `--scene-dir`, `--json`, `--max-wpm` |
| `tools/qwen3_tts.py` | Qwen3-TTS client (clone, built-in voice, voice design) calling a Modal or RunPod endpoint |
| `tools/pacing.py` | Measures wpm and slows takes with pitch-preserving ffmpeg `atempo` |
| `tools/voice_prosody.py`, `pick_takes.py` | Measures pitch spread (Praat), widens a flat reference, picks the best of N takes |
| `tools/captions.py` | Word-level `.captions.json`, aligned to the script text; SRT/VTT; whisper or ElevenLabs Scribe |
| `tools/sync_timing.py` | Rewrites the config's `durationSeconds` from the real audio lengths |
| `tools/qc.py` | Pre/post render checks: missing assets, narration vs scene length, wpm, LUFS, frozen or black frames, layout and contrast |
| `tools/addmusic.py`, `pick_music.py`, `audition.py` | Mixes music with sidechain ducking; scores takes; lays each take under the picture |
| `tools/sfx_search.py` | Openverse/Freesound CC0 or CC-BY sounds, writes an attribution file next to each |
| `tools/contact_sheet.py`, `copy_lint.py`, `cutdown.py`, `highlights.py` | Contact sheet of cuts, copy lint, 9:16 cut-downs, highlights |
| `tools/music.py`, `music_gen.py`, `sfx.py`, `flux2`, `ltx2`, `sadtalker`, `soulx`, `upscale`, `dewatermark`, `youtube_*`, `video_job`, `video_mcp`, `blender_render`, `manim_render`, `lecture` | Paid APIs, GPU tools or out of our scope |
| `playwright/scripts/record-demo.ts`, `record-interactive.ts`, `flows/form-demo.ts` | Recorders (scripted; you drive it and Esc stops) |
| `lib/components/` | `Stage`, `Cursor`, `cues.ts`, `Captions`, `NarratorPiP`, `SplitScreen`, `LogoWatermark`, transitions, and more |
| `lib/project/types.ts` | `project.json` schema (phases, scene status, sessions) |
| `templates/` | `product-demo`, `sprint-review(-v2)`, `ds-release-notes`, `howto`, `lecture`, `concept-explainer-short` (moviepy) |
| `examples/ds-free-schedule-demo` | Smallest complete synthetic UI demo: 26s, cursor, narrator tile, SFX |
| `brands/<b>/` | `brand.json` (colours, fonts, spacing, type), `voice.json`, optional `copy.md/json` and `ident/` |
| `docker/` | Modal/RunPod apps for Qwen3-TTS, ACE-Step, LTX, FLUX and others |

## 2. Voice cloning

- **Engine:** only Qwen3-TTS, run on a **cloud GPU** (Modal by default, or RunPod). `qwen3_tts.py:generate_audio(... cloud="modal")` uploads the reference clip to R2 storage and sends `{mode:"clone", ref_audio_url, ref_text}`. Other providers: ElevenLabs and 60db (paid, no local clone).
- **Storage per brand:** `brands/<b>/voice.json` → `qwen3.clone = {refAudio: "assets/voice-reference.wav", refText: "exact transcript"}`, plus `tone`/`instruct`, kept next to the ElevenLabs fields. A narrator voice lives in `assets/voices/lugh.json` (`provider, cloud, refAudio, refText, maxWpm: 165`).
- **The `/voice-clone` flow** (`commands/voice-clone.md`) checks the reference length with ffprobe: under 8s, warn hard; 12 to 25s is ideal; fewer than about 25 words, warn. It then makes a test clip, asks which tone to use and saves the JSON.
- **Key lesson** (`docs/voiceover.md`): "the clone copies your pace". To fix a fast or flat clone, fix the **reference**, not the output: `voice_prosody.py expand --pitch 2.0 --tempo 0.85` (PSOLA via parselmouth). Then generate 3 takes per sentence and let `pick_takes.py` score them (pitch sd minus 1 point per 10 wpm outside the target band). `--max-wpm 165` is a safety net (atempo, floor 0.85x).
- **A scene header line** `[tone: warm]` or `[instruct: ...]` at the top of a scene's `.txt` overrides the tone for that scene (`voiceover.py:process_scene_directory`).
- **Swapping in a local engine:** add `--provider chatterbox` and a `generate_single_audio_chatterbox()` that returns the same dict, `{success, output, duration_seconds, duration_frames_30fps}`, then call `_apply_pacing_qc()`. Nothing downstream changes, because sync_timing, captions and qc read only the MP3, the `.txt` and the JSON. Store `chatterbox: {refAudio, refText, exaggeration, cfg}` in voice.json.

```python
# tools/pacing.py: deterministic pace fix
MIN_ATEMPO = 0.85        # never stretch harder; artifacts beyond
WARN_FAST_WPM = 170; WARN_SLOW_WPM = 110
MIN_WORDS_FOR_LABEL = 6  # below this a wpm figure is noise
```

## 3. `/record-demo` (Playwright)

- **Recorder:** Playwright's own `context.recordVideo` (WebM; not a CDP screencast, not screenshots). Afterwards ffmpeg runs `-c:v libx264 -crf 20 -r 30 -movflags faststart` to make an MP4, then ffprobe reports `durationSeconds` for the config (`playwright/scripts/record-demo.ts`).
- **Cursor:** headless Chromium shows no cursor, so they inject CSS and a DOM dot (orange, 20px) that follows `mousemove`, squashes on `mousedown` and throws a 0.4s ripple. It has to be re-injected after every navigation, and `page.evaluate` throws while a page is navigating (wrap it in try/catch).
- **Timing:** `slowMo` 50 to 100 ms at launch, plus hand-written `waitForTimeout` pauses. Nothing ties the recording to the narration. The demo is later fitted with `playbackRate = raw/narration` (`docs/timing.md`).
- **Login:** only a sketch, `fill('#email')`/`fill('#password')`, then `waitForURL`. `reference.md` mentions `storageState`, and `_internal/reviews/playwright-review.md` admits there is no working auth example. Cookie banners are clicked away with a list of selectors.
- **Laptop scaling:** viewport `1920*0.75` with `deviceScaleFactor 1/0.75` still records at full 1080p.
- **Into Remotion:** the MP4 goes in `public/demos/`, and `templates/product-demo/src/components/slides/DemoSlide.tsx` shows it with `<OffthreadVideo src={staticFile(content.videoFile)}>` inside a fake browser frame. There is no zoom on the recording itself.
- **Their own advice** (CLAUDE.md, `skills/synthetic-ui-demo`): when the source code is readable, *prefer a synthetic demo over a Playwright recording*. `Stage` has camera keyframes `{f,z,x,y}` and `Cursor` has `visitPath` / `boxMid` / ripples. `followCamera()` crops 9:16.

## 4. Timing, brand, render, captions, music

- **Audio first, then picture.** Each scene is a `.txt`, voiced to an `.mp3` next to it, then `captions.py` writes `.captions.json`. In `lib/components/cues.ts`, `voice([{file, at, captions}])` builds the scene and `cue('save', {offset:-3})` returns the frame where the word "save" starts, so clicks, typing and camera moves follow re-voiced narration. A cue whose word is missing **fails the bundle**. For config templates, `sync_timing.py --apply --padding 1` rewrites durations instead.
- **Budgets** (`docs/timing.md`): 150 wpm = 2.5 words/s; demo scenes 30 to 50% narration; numbers read about 20% longer than their word count suggests; a wpm figure is not reliable under about 10 words.
- **project.json** (`lib/project/types.ts`): phases go planning → assets → review → audio → editing → rendering → complete. Each scene has a status (`needed`/`asset-present`), and a sessions log. `/video` checks the plan against the files on disk and regenerates the project's CLAUDE.md, so a new session starts with the context it needs.
- **Brand:** `brand.json` holds tokens, and `lib/generate-brand-ts.ts` turns them into the template's `brand.ts`/theme.
- **Render:** `npm run render` (Remotion, 30fps). After it, `qc.py --render out.mp4 --fix` normalises to -14 LUFS / -1 dBTP with ffmpeg `loudnorm` (the templates don't normalise), checks for frozen or black frames, then `contact_sheet.py`.
- **Captions:** `captions.py --engine whisper` (openai-whisper with torch) takes word timing from the transcript and spells the words as the `.txt` has them; under 60% match means the script is stale. The `<Captions>` component does karaoke highlighting. `--joined --gap-ms` shifts each clip's timings onto the joined timeline.
- **Music:** a Remotion `<Audio volume={0.15}>` bed, or `addmusic.py --duck` (ffmpeg `sidechaincompress`, threshold .03, ratio 8, 20/400 ms). Generation is ElevenLabs or ACE-Step (GPU). Free options are only `sfx_search.py` and your own files.

## 5. Licences

- Repo: **MIT** (c) 2024 Digital Samba (`LICENSE`).
- Bundled SFX: Freesound **CC0**, each with an `.attribution.txt` (e.g. `templates/lecture/public/audio/sfx/`). The SFX in `examples/ds-free-schedule-demo/public/audio/sfx/` have no attribution files and the README says they were made with `tools/sfx.py` (ElevenLabs), so their provenance is unclear. Don't reuse them.
- Fonts: Inter and JetBrains Mono under **OFL** (`templates/howto/public/fonts/*/OFL.txt`).
- Voice samples: the reference clips are personal voices (`brands/*/assets/*.wav`). Don't copy them.
- **Remotion itself is not MIT.** The repo only links to remotion.dev/docs/license (`skills/remotion-official/remotion-license/REFERENCE.md`). From memory, not checked against that page: free for individuals and small companies, with a paid company licence above a headcount limit. Check the live page against Aidapt's size before using it for client work.

## 6. Token efficiency

- **A registry** (`toolkit-registry.json`) plus a CLAUDE.md table that sends Claude to *one* doc per task, so it doesn't load everything.
- **Decisions are made in advance:** 30fps, 1920x1080, 150 wpm, 1s padding, `--max-wpm 165`, -14 LUFS, music at 0.15, ducking parameters, slowMo 50, scale 0.75, OffthreadVideo only, `wipe()` between acts, a design rulebook ("no gradients, glows...").
- **Tools emit `--json`** (durations, frames, wpm, pacing label), so Claude reads numbers instead of reasoning about them.
- **Steps are deterministic, not retried by hand:** atempo clamp, pick_takes scoring, cue lookup, sync_timing, qc `--fix`.
- **State lives on disk:** `project.json` and the auto-written CLAUDE.md let a session resume without asking questions again.
- **Where it falls short:** the commands still ask up to 6 questions with AskUserQuestion (`record-demo.md`), and the large skills (blender 678 lines, video.md 559) are expensive if loaded.

## 7. Verdict for our stack (Windows, CPU only, free, Chatterbox, Remotion)

**COPY as is**
- `tools/pacing.py` (wpm, labels, atempo clamp): pure ffmpeg, runs on CPU.
- `lib/components/cues.ts` + `Cursor.tsx` + `Stage.tsx`: the narration-linked clicks and camera are what our walkthroughs need.
- The cursor + ripple injection and `dismissCookieBanners` from `playwright/scripts/record-interactive.ts`, and the WebM → MP4 30fps ffmpeg line.
- Pacing tables from `docs/timing.md` (word budgets, narration density by scene type, drift fixes), as reference text.
- `addmusic.py` ducking: `build_mix_command` only, without the ElevenLabs import.
- The `qc.py` render checks: loudness `--fix`, freezes and black gaps.
- The `sfx_search.py` approach: Openverse, CC0/BY only, an attribution file per sound.

**COPY and adapt**
- `/voice-clone` checks (reference length 12 to 25s, transcript must match, tone) → retarget to Chatterbox. Store `chatterbox{refAudio, refText, exaggeration, cfg_weight}` in `brands/<client>/voice.json`.
- `voiceover.py --scene-dir --json` contract → our wrapper writes `NN_name.mp3` next to `NN_name.txt`, plus the same JSON. Keep our faster-whisper check, then run `_apply_pacing_qc`.
- `voice_prosody.py` + `pick_takes.py` → useful, but 3 takes is about 3 min per line on our CPU. Default to 1 take and run pick_takes only on lines flagged fast or flat.
- `captions.py` → change the whisper engine to **faster-whisper** (already installed, lighter than openai-whisper with torch), and keep the script-text alignment and `--joined` logic.
- The recorder → drive it from Claude (Playwright MCP or a scripted flow). Add `storageState` login (save once, reuse; never type real passwords) and **log a timestamp for each action**, so the zoom/camera keyframes in Remotion can be placed on the recording. Wrap `<OffthreadVideo>` in a Stage-style transform for zoom; the repo has no zoom on recordings.
- `project.json` phases + auto-written project CLAUDE.md → trim the phases to: script → voice and record in parallel → assemble → qc → ship.
- `brand.json` tokens → one file per client.

**SKIP**
- ElevenLabs, 60db, Qwen3 cloud, RunPod/Modal, R2, ACE-Step, LTX, FLUX, Ideogram, SadTalker/SoulX, upscale, dewatermark: paid or GPU.
- Blender, Manim, lecture, parody-short, youtube_*, video_job/MCP, the sprint-review and ds-release-notes templates: out of scope.
- `remotion-official` copy: pull it from upstream if needed.
- The SFX and voice reference files under `examples/ds-*` and `brands/`: unclear provenance or personal voices.
