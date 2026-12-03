# 03: framecraft, ultrademo, promo-video, demo-video

Read-only study, 2026-12-03. Nothing was installed or run. Paths are relative to `video-skill-research/repos/`.

**Short answer:** Ultrademo is the only one that records the real app, and it matches our target closely: Playwright session video, per-scene clips, a persistent login profile, a TTS cache, and a Remotion render that fits each clip to its narration. Framecraft and demo-video make synthetic HTML slides. Promo-video makes Remotion motion graphics. From promo-video, take the Whisper check loop. Leave its code.

---

## 1. Ultrademo (`new-xp_ultrademo`), Apache-2.0 (`LICENSE`, `NOTICE`)

**Note:** `SKILL.md` now redirects to `ultrademo-hq/ultrademo`. The actual workflow is in `.claude/skills/ultrademo/CLASSIC.md`.

**Pipeline:** `capture/capture.mjs` → `storyboard.json` → `tts/tts.mjs` → `scripts/render.mjs` (Remotion `render/src/Demo.tsx`). Run them in that order every time, because capture rewrites the storyboard without its audio fields.
- `projects/<app>-<topic>-<YYYY-MM-DD-HHMM>/flow.mjs` holds the scenes, written from `capture/flow-template.mjs`.
- There are two user gates: a **script gate** before capture and a **review gate** after the first render.

**Capture (real browser video):**
- One Playwright context with `recordVideo` at 1920x1080 records the whole session.
- Each `media:'clip'` scene logs wall-clock start and end times. After the run, ffmpeg `trim`s each clip out of the session video (libx264, `-crf 18 -preset medium -r 30`).
- `rec.skipWhile()` cuts spinner dead time out of the clip.
- The cursor is a separate timestamped event track, drawn as a synthetic cursor with click ripples in Remotion.
- Still scenes are a screenshot plus a focus point. Remotion adds a Ken Burns zoom of 1.35x on the target's bounding-box centre (`Demo.tsx` ~L532).
- `redactScript` and `inject` use `addInitScript`, so they work on every page, including clips.

```js
// capture.mjs: eased mouse travel that is logged for the cursor overlay
const durMs = Math.min(900, Math.max(350, dist * 0.8));
for (let i = 1; i <= steps; i++) {
  const e = easeInOut(i / steps);
  await page.mouse.move(cur.x + (to.x - cur.x) * e, cur.y + (to.y - cur.y) * e);
  await page.waitForTimeout(durMs / steps);
}
events.push({t: now(), type: 'move', x: cur.x, y: cur.y});
```

**Login and credentials (`scripts/login.mjs`):**
- The skill never accepts a password in chat.
- `npm run login -- <profile> <url>` opens a headed persistent context, preferring `channel:'chrome'` because SSO blocks bundled Chromium. The user signs in and closes the window.
- The script then reopens the profile headless, screenshots it, and regex-checks the page text for "sign in|log in". That shows whether the session actually persisted.
- Captures reuse the session with `profile:'<name>'`.
- Simple form logins can instead read `APP_EMAIL`/`APP_PASSWORD` from `.env` in `flow.setup`.

**Narration sync:** narration sets the timing, and clips are fitted to it.
```js
// render.mjs (mirrors Demo.tsx)
const clipRate = (s) => { const narration = (s.audioDuration ?? 4) + 0.7;
  if (!s.clipDuration || s.clipDuration <= narration) return 1;
  return Math.min(1.3, s.clipDuration / narration); };   // speed clip up to 1.3x
const sceneSeconds = (s) => Math.max(narration, clip/rate + 0.4);  // freeze on end frame
```
- A clip shorter than its line freezes on the end screenshot.
- Intro and outro slides start their audio 0.75 s after the card appears.
- Nothing checks the timing with Whisper. It relies on measured durations instead.

**TTS (pluggable, `tts/tts.mjs`):**
- Fallback chain: ElevenLabs `with-timestamps`, then Piper, then macOS `say`.
- ElevenLabs alignment is collapsed to word timings, which drive karaoke captions.
- **sha256 cache** of `engine:voice:text` per line, so changing one line re-synthesises only that line.
- To add Chatterbox, add a `synth` function, put it in the `engine` chain, and get word timings from faster-whisper.

**Intake:**
- **Round 1:** URL plus brief, project name, light or dark, sign-in method, voice key.
- **Round 2, after scouting:** duration options costed at 6 to 10 s per scene, start scene and golden path, intro and outro cards, caption theme, output formats, redaction, brand colour.
- **Scouting** comes first. It produces a coverage map with FOUND, PARTIAL or NOT FOUND per brief item.
- **Rules:** every claim must be visible on screen (evidence rule), and an uncapturable beat is never faked.

**Render options:**
- Default Remotion H.264 MP4 at 30 fps.
- Flags: `--vertical`, `--gif` (every 2nd frame at 0.5 scale), `--no-captions`, `--stems` (clean video, narration.mp3 built with `adelay`/`amix normalize=0`, and a timeline SRT).
- Old renders are archived to `out/archive/`.

**Music:** none. Ultrademo has no music track and no ducking.

**Tokens:**
- *Efficient:* the work is deterministic scripts, and the TTS cache plus `skip:true` keep retakes cheap.
- *Wasteful:* CLASSIC.md is long (166 dense lines) and loads on every run.

---

## 2. framecraft (`vaddisrinivas_framecraft`), MIT (stated in `plugin.json` and the README; there is no LICENSE file)

**Pipeline (`framecraft.py`):**
1. `scenes.json`
2. Edge TTS per scene (`_generate_edge_tts`, macOS `say` fallback)
3. Auto duration: audio length + 1.5 s (`DURATION_BUFFER`)
4. HTML from a template or `custom_html`
5. Playwright screenshots, one PNG per frame
6. Per-scene libx264 MP4 (`-preset fast -crf 20`)
7. `xfade` crossfade chain
8. Narration padded with `apad` to each scene and concatenated
9. Music mixed in, then muxed

It runs three ways: as an MCP server (`framecraft_mcp.py`), as a CLI, or by driving the Playwright, ffmpeg and edge-tts MCPs directly (see `.mcp.json`).

**Capture:** synthetic only. The app appears as screenshots or fake browser mockups (`templates/browser-mockup.html`). There is no login handling because no real app is driven.

**Bug in frame capture:** it screenshots in real time and sleeps between shots.
```python
for frame in range(total_frames):
    page.screenshot(path=frame_path)
    page.wait_for_timeout(int(interval_ms))   # plus 30-50 ms per screenshot = time drift
```
Each frame takes 1/fps plus the screenshot time. CSS animations therefore play back about 1.5 to 2x slow, and they drift from the audio. LEARNINGS.md confirms that render runs at 2 to 3x real time. The correct way is a virtual clock or Remotion.

**Sync:** scene length equals TTS length + 1.5 s. Each audio file is padded to its scene length minus the transition. There is no Whisper check.

**Captions bug:**
- Edge TTS `SubMaker` writes one SRT per scene.
- They are then concatenated as is. The comment at ~L803 says "not time-aligned", so every cue starts at 0.
- Separately, `export_all_formats` burns captions in with `subtitles=` and `force_style`.

**Music:** `volume=0.15` then `amix duration=first:dropout_transition=2`. The level is static, with no ducking.

**Exports:** a GIF built with palettegen/paletteuse, a baseline-profile MP4, and a LinkedIn version with burned-in captions. `validate_video` uses ffprobe and `blackdetect`.

**Intake:** none. Story-structure tables, a pacing guide (for example, 3 to 4 s of scene holds 8 to 12 words) and a quality checklist are in `skills/demo-video/SKILL.md` (424 lines).

**Tokens:** the skill file is long. The single `render_video` MCP call is efficient. Asking Claude to hand-write HTML per scene costs a lot.

---

## 3. promo-video (`buildatscale-tv_claude-code-plugins/plugins/promo-video`), MIT (README)

**Pipeline (`SKILL.md`), in 5 phases:**
1. Product context, either from a git log analysis or the user's description.
2. Duration, theme, voice and transitions.
3. A scratch Remotion project (`npx create-video --blank`), previewed in Studio.
4. Voiceover with ElevenLabs.
5. Music and final render.

It generates motion graphics, not recordings. The other video files are `voiceover.md`, `promo-patterns.md` and `metallic-swoosh.md`. The other plugins in the repo (`nano-banana` images, `buildatscale` hooks) are not video tools.

**The Whisper overlap check is a detector, not an auto-fixer.** `scripts/generate_voiceover.py`:
1. `sections = [(start_s, text), ...]`, with start times set by hand about 1 s after each scene starts.
2. Each section is synthesised. ffprobe gives its duration, with a pre-warning if `start + dur > next_start`.
3. A silent base track is built. Each clip is placed with `adelay` and mixed with `amix`, then `loudnorm I=-16`.
4. Whisper `tiny` transcribes the full mix.
5. Each section's first 20 characters are matched against the segment text. A section is flagged if it starts more than 0.5 s early, or if its end runs past the next start.

```python
for i, (start_time, text) in enumerate(sections):
    next_start = sections[i+1][0] if i+1 < len(sections) else VIDEO_DURATION
    for seg in segments:
        if text[:20].lower() in seg.get("text","").lower():
            if seg["start"] < start_time - 0.5: issues.append(f"Section {i} starts too early")
            if seg["end"] > next_start: issues.append(f"Section {i} overlaps into next scene")
            break
```

The fix is done by the model following prose rules (`voiceover.md` Step 7). The order is: shorten the text, add "...", then push the next start 1 to 2 s later. After that it regenerates and re-verifies until there are zero overlaps, without asking the user.

Weaknesses:
- Exact substring matching on Whisper text misses whenever Whisper re-punctuates. A missed section is then silently "OK".
- `amix` without `normalize=0` divides each input by N, and loudnorm hides that.
- The ffprobe pre-check alone already catches most overlaps.

**TTS:** hard-wired to ElevenLabs (`urllib`, 4 fixed voice IDs). It is not pluggable.

**Intake:** AskUserQuestion JSON blocks with options pre-filled from a README scan:
- Input source
- Product, audience, pains and features
- CTA
- Duration (30/60/90 s), theme and voice
- Transitions (section, feature and CTA types, plus speed)
- Music

**Render:**
- `npx remotion render ... --image-format png --crf 1` (near lossless, large and slow).
- Then `-c:v copy` mux with the mixed audio.
- 1920x1080 at 30 fps.

**Music:** 3 Pixabay MP3s are bundled. They are mixed at `volume=0.10` with a 2 s fade in and a 3 s fade out, using a fixed `st=57` that only fits a 60 s video. There is no ducking.

**Licence caution:** the plugin is MIT, but the bundled MP3s fall under the Pixabay Content License. Don't redistribute them inside our pack.

**Tokens:** the skill is about 400 lines plus 346 for voiceover.md, and it starts with a 100-commit git analysis. The whole composition is hand-built each time, which is expensive.

---

## 4. demo-video (`alirezarezvani_claude-skills/engineering/demo-video`), MIT (root `LICENSE`)

The folder is present. It is a shortened rewrite of framecraft's SKILL.md, about 100 lines plus `references/scene-design-system.md` at 61 lines. The pipeline is the same: HTML, then Playwright screenshots, then Edge TTS, then an ffmpeg crossfade. It outputs `scenes/`, `narration/*.txt`, `scenes.json` and `build.sh`. It has no code, no login handling and no music, and it cites framecraft directly. Its main value is the lean format and an anti-pattern table. Copies under `.codex/.gemini/.hermes/.vibe` are mirrors.

---

## What we still need (none of the four has it)

- Real **ducking**: `sidechaincompress` with narration as the key.
- **Auto zoom from click events on recorded clips.** Ultrademo zooms stills only. Its clip cursor track could drive zoom keyframes.
- **Parallel voice and capture.** All four run them in sequence, though Ultrademo's storyboard split makes running them in parallel easy.
- A Windows-safe TTS fallback. Ultrademo's `say` is macOS only, and Piper needs a pip install.

---

## Verdict

| Part | Verdict | How / why |
|---|---|---|
| Ultrademo `capture.mjs` recorder (session `recordVideo` → per-scene trim, `skipWhile`, eased cursor + event track) | **COPY and adapt** | It is our capture core. Keep the Apache-2.0 notice. Add zoom keyframes from click events. |
| Ultrademo `login.mjs` persistent profile + headless verify | **COPY as is** | It matches our "Claude logs in" need, and no password ever goes through chat. Add a Claude in Chrome path only for sites that block automation. |
| Ultrademo `flow.mjs` scene contract (`prepare/record/script/settleMs/skip/redactScript`) | **COPY and adapt** | Use it as our scene schema, with the script attached to each scene. |
| Ultrademo `tts.mjs` sha256 per-line cache + engine chain | **COPY and adapt** | Swap the engines for Chatterbox (primary) and Edge TTS (free fallback). Get word timings from faster-whisper. |
| Ultrademo clip-fit maths (`clipRate` ≤1.3x, freeze on end frame, 0.7 s hold) | **COPY as is** | It is simple, deterministic sync. Port it into our Remotion template. |
| Ultrademo `--stems` (adelay + `amix normalize=0` + timeline SRT) | **COPY as is** | This gives correct audio placement and captions in one pass. |
| Ultrademo CLASSIC.md rules (script gate, coverage map, evidence rule, honest failure, frame check at scene midpoints) | **COPY and adapt** | Shorten them to about 60 lines in our SKILL.md and move the detail into references. |
| promo-video Whisper check | **COPY and adapt** | Run faster-whisper on each per-line WAV against its scene window, using fuzzy matching (rapidfuzz) instead of `text[:20]`. Keep the "fix without asking: shorten, then pause, then shift" loop. |
| promo-video `generate_voiceover.py` (ElevenLabs) | **SKIP** | It is paid and hard-wired, and its `amix` drops the level. |
| promo-video AskUserQuestion intake blocks | **COPY and adapt** | Use the format (options pre-filled from a scan). Drop the transition and voice-ID questions. |
| promo-video music mix `volume=0.10` + fixed fades | **SKIP** | Replace it with sidechain ducking and fades computed from the duration. |
| promo-video bundled Pixabay MP3s | **SKIP** | Third-party licence. Point to a local free music folder instead. |
| promo-video `--crf 1` PNG render | **SKIP** | Too slow for a CPU-only machine. Use CRF 18 to 20. |
| framecraft frame-by-frame screenshot renderer | **SKIP** | Wall-clock frame capture drifts. Remotion already does this correctly. |
| framecraft `xfade` offset formula + `apad` per-scene audio | **COPY and adapt** | Useful for an ffmpeg-only quick mode with no Remotion. |
| framecraft `validate_video` (ffprobe + blackdetect) and GIF palette command | **COPY as is** | A cheap final QA gate and GIF export. |
| framecraft SRT concat | **SKIP** | Its cues are not time-offset (bug). |
| framecraft / demo-video HTML templates, colour system, story structures | **SKIP** (structures: skim) | Synthetic slides and an off-brand palette. Our videos show the real app. |
| demo-video lean SKILL.md shape | **COPY and adapt** | Use it as a size target (about 100 lines plus references) for token efficiency. |
