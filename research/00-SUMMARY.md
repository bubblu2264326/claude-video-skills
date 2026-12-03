# Video skill research: summary and proposed skill pack

Date: 2026-12-03. Everything here was read only: no repo code, installer or setup script was run.

## What is on disk

`repos/` (shallow clones, 15 repos):

| Repo | Licence | Why we keep it |
|---|---|---|
| digitalsamba_claude-code-video-toolkit | MIT | Voice provider pattern, pacing check, cue to word timing, ducked music, QC loudness, project.json resume |
| new-xp_ultrademo | Apache 2.0 | Best real app capture: saved Chrome profile login, cut dead waits, fake cursor, clip fit (speed up to 1.3x or freeze) |
| OrrrGE_autoRecording | MIT | Closest to our goal: one story file (`d.say`, `d.click`, `d.zoom`, `d.mark`) to a narrated 1080p60 demo, Whisper verify, Windows supported |
| gooseworks-ai_goose-skills | MIT | `survey.py` contact sheets, audio mix. `video-polish` was retired; last version saved in `notes/` scratch (see 02) |
| abhattacherjee_claude-code-skills | MIT | Zoom maths (box + 15% padding, max 3 zooms), freeze and narrate timeline, still check before render |
| buildatscale-tv_claude-code-plugins | see repo | Whisper overlap check idea (detect only; needs fuzzy matching) |
| vaddisrinivas_framecraft | MIT (stated) | Crossfade maths, black frame check, GIF export only |
| alirezarezvani_claude-skills | MIT | Size target for a lean SKILL.md, nothing else |
| noamdorr_saas-product-demo-video | MIT | Render and check loop, 90 gotchas, intake questionnaire |
| Vincentwei1021_video-shotcraft | Apache 2.0 | 124 shot recipe cards for Remotion promos |
| gnawbit_tabretake | MIT | Record a flow once as JSON, replay after UI changes |
| snomiao_demowright | MIT | Playwright plugin: visible cursor, keystroke badges, subtitles |
| getopenscreen_openscreen | MIT | Screen recorder with auto zoom and a CLI, for non browser apps |
| remotion-dev_skills | see repo | Official Remotion agent skills |
| heygen-com_hyperframes | Apache 2.0 | HTML + GSAP engine for fast reels |

`notes/01` to `04` hold the detailed findings, file paths and copy/adapt/skip verdicts per repo.

## Decisions recommended

- **Engine:** Remotion stays the default (composition, zoom, captions, cards). ffmpeg for cutting and assembly. HyperFrames for quick faceless reels. Skip Motion Canvas, Revideo, Editly, MoviePy.
  - Licence: Remotion is free only up to 3 people; above that it is $25 per seat a month or the per render plan. Our records say the owner confirmed the licence on 2026-11-16; check that covers the whole team using the pack.
- **Human final touch:** DaVinci Resolve Free (Remotion exports OTIO timelines it imports). No Premiere, no cracked copies. OpenCut is real and popular but mid rewrite with no agent tools yet: watch it. Kdenlive/Shotcut are fine free backups.
- **Other Adobe swaps:** Photopea/GIMP/Krita (Photoshop), Inkscape (Illustrator), Remotion/Blender (After Effects), Audacity (Audition).
- **Voice:** keep Chatterbox (MIT; Multilingual V3 adds Arabic). Avoid F5-TTS and XTTS v2 for client work (non commercial weights).
- **Recording outside the browser:** OpenScreen fork or Cap. Inside the browser: our own Playwright recorder.

## Proposed skill pack: one entry skill, five phases

1. **Intake + script (gate).** Fixed questions with defaults: audience, the one thing to remember, length, voice yes/no, brand. Claude scouts the app first (ultrademo), then writes the script as a story file (autoRecording style: say / click / zoom / mark per beat). Every claim must be visible on screen. User approves.
2. **In parallel, after approval:**
   - **Voice:** `voice-clone` (Chatterbox) generates per line, cached by hash of voice + text, Whisper check with fuzzy match, pacing check (digitalsamba).
   - **Capture:** Playwright with a saved Chrome profile. The user signs in once by hand in that profile; Claude never types real passwords. Demo/test logins on staging can come from a local `.env`. Each click and keystroke is logged with its box and timestamp, so zoom targets are exact (no vision guessing). Fake cursor and click ripples injected (demowright/digitalsamba). Claude in Chrome is only for apps Playwright cannot reach; then the screen is captured with ffmpeg or OpenScreen while it drives.
3. **Fit.** Narration sets the length: clips sped up to 1.3x or frozen on the last frame (ultrademo); cues land on the narration word (digitalsamba `cues.ts`).
4. **Polish.** Zooms from the action log (centred, eased, 0.5 s lead, 2 to 3 s hold, few per scene), captions from faster-whisper, music ducked under voice, -14 LUFS, title and chapter cards in Remotion.
5. **QA + deliver (gate).** Contact sheet, Whisper check, claim and brand check, master + share copy, optional OTIO export for Resolve.

## Update 2026-12-03: handwritten / whiteboard animation

Cloned: `iart-ai_explainer-video-skills` (MIT; whiteboard, diagram, isometric and explainer skills, which
are method guides with no code or hand art), `yangagent_whiteboard-animation-skill` (image to hand-drawn
video with OpenCV; no licence file, so ideas only), `kv0906_cc-skills` (animated-diagram, Remotion),
`dai-shi_excalidraw-animate` (Excalidraw drawings animated stroke by stroke).

Built into `walkthrough-video`: a code-drawn marker or pencil riding every stroke tip, steady pen speed,
one drawing at a time, tight text boxes, whiteboard scenes (boxes, arrows, handwriting), and pictures
sketched in as line art then coloured (ffmpeg edge detection, no AI, no cost).

Base to start from: autoRecording's story file + recorder, ultrademo's login and clip fit, our `voice-clone` for narration, our Remotion template for the finish. Replaces the token-heavy parts of `video-studio` for walkthroughs.
