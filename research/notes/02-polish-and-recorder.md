# 02 - video-polish (goose-skills) + demo-video record/produce (abhattacherjee)

Studied 2026-12-03. Read-only: no installs, no repo code run. Both repos are **MIT** (`gooseworks-ai_goose-skills/LICENSE`, `abhattacherjee_claude-code-skills/LICENSE`, plus `plugins/demo-video/LICENSE`). Copying with the copyright notice kept is fine.

## 1. gooseworks `video-polish`

**Status: retired and deleted from the clone.** `retired-skills.json:897` says "Old local video recipe; no current recipe uses it". The clone is shallow, so I pulled the last version from GitHub history (commit `7fb319c`, path `skills/design/packs/video-production/video-polish/SKILL.md`, deleted in `96a8361` on 2026-10-23). Saved copy: `C:\Users\Admin\AppData\Local\Temp\claude\s\025463691852\scratchpad\vp\SKILL.md`. It is SKILL.md only, 364 lines, with no scripts.

- **Inputs:** an existing recording (MP4/MOV/WebM) with narration audio, plus optional music, optional "zoom when he says X" notes, and optional forced timestamps.
- **Steps:** ffprobe the file, then whisper-cpp `base.en` gives word timestamps. The model reads the transcript for cue phrases ("look at this", "notice", named UI elements). For each cue it extracts the frame at that exact time, draws a 5% grid with Pillow and **reads focusX/focusY off the grid by eye** (vision). It then writes a keyframe array, renders `remotion still` for every keyframe to self-check, and does the full Remotion render.
- **When to zoom:** narration word timings. Start the move **0.5 s before** the word, hold 2-3 s, start and end at 1.0x. Moving between two targets dips to 1.5x and does not go back to full view. Adjacent elements get a 3-5 s slow pan at the same zoom. Distant jumps take at most 1-1.5 s. A zoom table maps content to levels: section 1.1-1.3, one chart 1.8-2.5, one cell or button 2.8-3.5.
- **Render:** Remotion CSS transform, smoothstep keyframe interpolation:
  ```ts
  const e = smoothstep(t);                 // c*c*(3-2c)
  zoom:   kf0.zoom   + (kf1.zoom   - kf0.zoom)   * e,
  focusX: kf0.focusX + (kf1.focusX - kf0.focusX) * e,
  ...
  transform: `scale(${zoom})`, transformOrigin: `${focusX*100}% ${focusY*100}%`
  ```
  **Flaw:** with `transform-origin` the focus point stays where it already is on screen instead of moving to the centre. A target at x=0.9 stays at 90% of the frame. Its gotcha #7 about black bars at the edges is also wrong, because scale above 1 around an origin inside the frame always covers the frame. Use translate plus scale to really centre the target.
- **Cursor:** nothing (no smoothing, no highlight). **Recording:** none.
- **Models/APIs:** whisper.cpp locally, free. Remotion is free for individuals and small teams (Remotion has its own company licence above a small team size; check that separately).
- **SKILL.md quality:** good rules and a thin pipeline. The timing heuristics and the zoom table are decided in advance. Coordinate measurement is left to the model, which is the error-prone part, and the still-frame check exists because of that. The prerequisites are macOS-flavoured (`brew`, `/tmp`).

### Other goose video skills worth knowing (all under `skills/video/`)
- `footage-cutlist/scripts/survey.py`: free and local. Builds timestamped contact sheets, scene cuts (`select='gt(scene,0.25)'`), per-second motion and "still" runs, so the agent can *watch* a recording. Has a re-survey mode at `--every 0.25`. Its framing rules include "never crop footage that has copy in it", and `fit: width` is the default.
- `mix-master/scripts/mix.sh`: one ffmpeg pass. VO `loudnorm` -16 LUFS + `adelay`, music bed + `sidechaincompress` ducking + `afade`.
- `caption-burn/scripts/captions.py`: Pillow + ffmpeg word-group burn-in with no libass. **But** `transcribe.py` calls fal Whisper through the paid GooseWorks proxy, so swap in local whisper.
- `stitch-videos-ffmpeg/scripts/montage.py`: JSON EDL with concat, xfade, SRT/word captions and a VO bed. Free.
- Everything with `fal`, `elevenlabs`, `h3`, `media-proxy` or `create-*-fal` is paid GooseWorks credits. Skip it.

## 2. abhattacherjee `demo-video` plugin

`smart-screen-recorder` is now `plugins/demo-video/skills/record/` (v1.3.0) and `product-video-creation` is now `skills/produce/`. There are 9 agents in `plugins/demo-video/agents/`.

### 2a. `record` (ex smart-screen-recorder)

**Pipeline (12 tracked tasks):** record, extract key frames, pick voice, product context, Storyteller agent proposes 3 themes, Demo Director (opus) writes `zoom-script.json` + `voiceover-script.json`, Zoom QA Verifier (opus) corrects boxes at full res, TTS, Timing Fixer, `build-timeline.py`, HTML preview with user feedback, render, mix, Post-Production Editor verdict (PASS / NEEDS_FIXES / RESHOOT).

**Recording (`scripts/record.sh`, `cursor-tracker.py`):** ffmpeg `-f avfoundation -capture_cursor 1 -pixel_format nv12` to **MKV** (survives Ctrl+C), then remux to MP4. A parallel Python process polls `Quartz.CGEventGetLocation` at the video fps, runs a `CGEventTap` click monitor, and snapshots active-window bounds via `CGWindowListCopyWindowInfo` + `NSWorkspace`. Output is JSONL lines `{t,x,y}`, `{click}` and `{type:"window"}`.

**Is it really macOS-only?** Capture and tracking are (AVFoundation, Quartz, AppKit, `say`). **Everything after recording is portable Python (opencv, numpy) + ffmpeg**: `extract-frames.py`, `apply-zoom-script.py`, `smart-zoom.py`, `build-timeline.py`, `render-timeline.py`, `mix-audio.py`, `preview-timeline.py`. Windows equivalents: ffmpeg `gdigrab`/`ddagrab` for capture, `pynput` or `win32api.GetCursorPos` + a mouse hook for cursor and clicks, `win32gui.GetForegroundWindow/GetWindowRect` for window bounds.

**Zoom decision, three generations in one repo:**
1. `smart-zoom.py` (legacy, cursor heuristics). **focus** mode is a 4-state machine (WIDE → APPROACHING → FOCUSED → RETREATING). It zooms in after the cursor stays still for 0.8 s within 30 px, and zooms out when the cursor moves 200 px away. **click** mode zooms on each click: 0.3 s in, 1.5 s hold, 0.5 s out. **velocity** mode is the legacy option. Camera smoothing is a per-frame exponential lerp (zoom-in 0.03, out 0.04, pan 0.06; 0.02 while focused, so it drifts gently after the cursor):
   ```python
   current_zoom += (target_zoom - current_zoom) * zoom_speed
   current_x    += (target_x    - current_x)    * pos_speed
   crop_x = int(current_x - crop_w / 2)   # then clamp, cv2.resize LANCZOS4
   ```
   The author's own lesson #1: "Heuristic zoom (velocity/dwell) fails for UI demos" (`record/SKILL.md:452`).
2. **Current approach, vision + bounding box.** The Director reads frames picked by `extract-frames.py`, which chooses moments from cursor pauses (≥0.6 s), clicks and large jumps (≥300 px), with clicks ranked highest. It emits at most **3 zoom events**, each with `target_box` in source pixels and a text `target_element`. The verifier re-extracts each frame at full res, finds the element by vision and rewrites the box. The zoom level is **derived from the box**, with no fixed zoom number (`apply-zoom-script.py:38-120`):
   ```python
   pad_x, pad_y = int(bw*0.15), int(bh*0.15)        # 15% padding
   if box_aspect > out_aspect: view_w=padded_w; view_h=int(padded_w/out_aspect)
   else:                       view_h=padded_h; view_w=int(padded_h*out_aspect)
   view_x = max(0, min(padded_cx - view_w//2, in_w - view_w))  # centre + clamp
   # full -> target over transition_in (smoothstep), hold, target -> full over transition_out
   ```
   Every event goes full → box → full. There is no box-to-box pan.
3. **Narration-first PLAY/HOLD timeline** (`build-timeline.py`). The Director also writes `hold_frames`. Output alternates PLAY segments (the source advances in 30% of real time, minimum 1.5 s) with HOLD segments (the source frame freezes while the narration plays; hold length = sum of clip durations + 0.5 s gaps + 0.3 s). The output runs about 40% longer than the source. Audio is placed with `adelay` + `amix` (`mix-audio.py`).

**Render:** OpenCV reads every frame, takes an integer crop, runs `cv2.resize` LANCZOS4, and pipes raw BGR into `ffmpeg libx264`. Output is 3840x2160. Integer crop coordinates can make slow zooms jitter. On our i7 CPU, 4K LANCZOS per frame is slow, so render at 1080p or 1440p.

**Cursor highlight:** none anywhere (no ripple, no enlarged cursor). The cursor is only burnt in by `-capture_cursor 1`.

**Models/APIs:** Claude agents (opus and sonnet) for vision and script, which are free under the Claude Code plan. **TTS is paid OpenAI `tts-1-hd` only** (`generate-tts.py:60`).

**Code quality caveat:** `render-timeline.py`, `build-timeline.py`, `generate-tts.py` and `mix-audio.py` contain **hard-coded paths** (`~/Desktop/screen-recording-20260315-084024-raw.mp4`) and a hard-coded `speech_groups` list. SKILL.md:434 admits they are a "worked example … not tools to run unchanged".

**SKILL.md design:** strong orchestration. Mandatory progress tasks, user gates at voice, theme and preview, a token-protected local preview server, and a final QA verdict loop. The "Lessons Learned" list (`SKILL.md:450-488`) is the most valuable part. The key rules are decided in advance (at most 3 zooms, 1.4-1.6x, 2-2.5 s transitions, never zoom in the first 3 s, voice leads the visual by 1-2 s). Creative choices and box coordinates are left to the agents.

### 2b. `produce` (ex product-video-creation)

Not a screen-recording pipeline. Remotion **scenes built from screenshots**: Hook, Intro, AnimatedPhone, HowItWorks, CTA. Flow: `scaffold-project.sh` (pinned Remotion + Tailwind + Lucide; installs only after the user agrees), the Storyteller agent writes the arc and per-scene VO with `instructions`, `capture-screenshots.sh` runs inline Playwright at a mobile viewport 390x844 @2x with `networkidle` + 3 s wait and hide-selectors, `generate-voiceover.sh` uses OpenAI `gpt-4o-mini-tts` (paid) or macOS `say`, the music-curator agent finds Pixabay/Mixkit/FMA tracks (free) fetched through an allow-listed `fetch-music.sh`, and `render-and-preview.sh` runs lint + tsc + render + a 7-frame contact sheet. Scene durations come from the audio lengths. Music sits at 0.08-0.12 under VO and 0.2-0.3 in gaps. "Never CSS transitions in Remotion." No zoom logic.

## 3. Verdicts for our pack (Windows, free, Chatterbox, Playwright or Claude in Chrome)

| Part | Verdict | How |
|---|---|---|
| `apply-zoom-script.py` `get_view_rect` (box → padded, aspect-fit, centred, clamped view; smoothstep in/out) | **COPY and adapt** | Core zoom maths. Add box→box pans (blend view A→B directly). Use float crops (`cv2.warpAffine` or Remotion `translate+scale`) to stop jitter. 1080p output. |
| Zoom targets from **our own action log** instead of vision guesses | **ADAPT (new)** | Playwright/CDP already knows `locator.boundingBox()` + timestamp for every click and type. Log `{t, action, box}` while recording, then exact `target_box`s with no Director estimation and no QA verifier. Keep a vision check only for Claude-in-Chrome runs. |
| Director rules + Lessons Learned (≤3 zooms, 1.4-1.6x, 2-2.5 s easing, wide first 3 s, VO leads 1-2 s, box width sets zoom) + video-polish timing rules (anticipate 0.5 s, hold 2-3 s, dip to 1.5x between targets, slow pan across adjacent items) | **COPY as is** into our SKILL.md as fixed rules | Merge both sets of rules. |
| Narration word timings → zoom keyframes (video-polish idea) | **COPY and adapt** | Chatterbox gives us the script text, so run local whisper (faster-whisper CPU) or forced alignment on the VO to get word times, then map script cue words to action-log boxes. |
| PLAY/HOLD narration-first timeline (`build-timeline.py`) | **COPY and adapt** | The best sync idea for walkthroughs. Rewrite without hard-coded paths or `speech_groups`, and drive it from our clip manifest. |
| `preview-timeline.py` HTML review page + feedback.json | **COPY and adapt** | Portable Python. Point it at our paths and keep the token/127.0.0.1 safeguards. |
| Zoom QA verifier / Post-Production Editor agents | **COPY and adapt** | Keep it as a lightweight still-frame check (video-polish's "render stills before full render" rule). Drop the macOS landmark table. |
| `smart-zoom.py` focus/click state machine + exponential smoothing | **COPY and adapt (fallback only)** | Use the click mode when we only have a raw manual recording plus a click log. The author says heuristics fail for UI, so it should not be the default. |
| `record.sh` + `cursor-tracker.py` | **SKIP (rewrite)** | macOS-only (avfoundation, Quartz). If needed: ffmpeg `ddagrab`/`gdigrab` to MKV + `pynput` click log. Usually unnecessary because Playwright records video (`recordVideo`) and logs actions itself. Keep the MKV-not-MP4 lesson. |
| `generate-tts.py`, `generate-voiceover.sh` | **SKIP** | Paid OpenAI / macOS `say`. Use Chatterbox. Keep the pattern: one file per segment + measured `actual_duration` manifest. |
| `mix-audio.py` | **SKIP** in favour of goose `mix-master/mix.sh` pattern (loudnorm + sidechain ducking), free. |
| video-polish Remotion composition | **COPY and adapt** | Reuse the keyframe/smoothstep structure in our Remotion template, but replace `transformOrigin` with translate-to-centre. |
| goose `footage-cutlist/survey.py` | **COPY as is (check deps)** | Free contact sheets + scene cuts + still runs, so Claude can watch our raw clips before editing. |
| goose `caption-burn/captions.py` | **COPY and adapt** | Keep the Pillow + ffmpeg burn-in. Replace `transcribe.py` (paid fal proxy) with local whisper word timings. |
| `produce` scaffold + Storyteller + screenshot scenes | **SKIP mostly** | We already have a Remotion template. Borrow only the music volume guide, the "durations from audio length" rule, the contact-sheet render check and the music host allow-list. |
| Progress-task checklist + user gates (theme, preview approval) | **COPY as is** | Good SKILL.md structure. |
| Anything fal/ElevenLabs/HeyGen/Higgsfield in goose | **SKIP** | Paid. |
