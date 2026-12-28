# Credits

The engine code was written for Aidapt. It starts from our own earlier store demo pipeline
(CDP screencast recorder, fake cursor, event log, zoom camera, Remotion composition), and borrows
ideas, not code, from these open-source projects. Study clones and notes:
`~/Projects/Resources For Projects/video-skill-research/` (read only).

| Idea | From | Licence |
|---|---|---|
| Saved browser profile login, the user signs in once by hand | new-xp/ultrademo | Apache 2.0 |
| Narration sets the length; speed up or hold the last frame | new-xp/ultrademo | Apache 2.0 |
| Voice provider kept separate, per line clips, pacing and loudness checks, ducked music | digitalsamba/claude-code-video-toolkit | MIT |
| Story file with say / click / zoom per beat, Whisper verification | OrrrGE/autoRecording | MIT |
| Zoom timing: lead before the action, 2 to 3 s hold, few zooms | gooseworks-ai/goose-skills video-polish | MIT |
| Zoom from a target box with padding, centred and clamped to the frame | abhattacherjee/claude-code-skills | MIT |
| Whisper check of narration timing | buildatscale-tv/claude-code-plugins promo-video | see repo |
| Whiteboard method: pen on the stroke tip, lift between strokes, steady linear speed, one element at a time | iart-ai/explainer-video-skills whiteboard-animation | MIT |
| Picture to sketch: line art first, then colour, with the pen riding the reveal | yangagent/whiteboard-animation-skill (idea only; no licence file, so no code or hand image used) | none stated |
| v2 motion system (2026-12-10 and 2026-12-14). Ideas only, all code written here: | | |
| Accelerating stagger, landing in real slots, readable sizes, at most a few impacts, outro as the energy peak, SFX pinning | Vincentwei1021/video-shotcraft `references/aesthetic-rules.md` | Apache 2.0 |
| Phone mockup and live waveform; scan and brackets; before/after slider; dot swarm; chapter push; title to label | video-shotcraft shot cards (`radial-ripple-phone-chips`, `voice-waveform-live`, `before-after-slider-scrub`, `chart-live-moves`, `bottom-push-stack-wipe`, `title-demote-to-label`) | Apache 2.0 |
| Camera budget, no pumping between near targets, zoom from the target box, keyframe-still checks | kv0906/cc-skills `huashu-design` (`camera-language.md`, `ui-demo-animation.md`, `launch-film-director-notes.md`) | MIT |
| Momentum across cuts, words rising out of a line mask, numbers only as labels on moving objects, use the film's own objects for b-roll | noamdorr/saas-product-demo-video (`animation-patterns.md`, `motion-language.md`, `b-roll-integration.md`) | MIT |
| Problem, change, gain arc for the value section | iart-ai/explainer-video-skills `script-to-screen-workflow.md` | MIT |
| Browser window on a wallpaper, scene push, ease-out "snappy" curve (0.16, 1, 0.3, 1) | codeverbojan/remotion-cinematic | MIT |
| Launch-film pacing reference | trycua/launchpad | MIT |
| Fonts, Arabic text and transitions API guidance | remotion-dev/skills (API guidance only; no licence file, so no text copied) | none stated |

Engines and tools: Remotion (company licence, see remotion.dev/license), Playwright (Apache 2.0),
ffmpeg, Chatterbox TTS (MIT) through the voice-clone skill, rough.js (MIT) for the sketch style,
Caveat, Plus Jakarta Sans, Inter and IBM Plex Sans Arabic fonts (SIL OFL, loaded through `@remotion/google-fonts` at render). Sound effects and music beds are made
by `engine/sound.py` from code, so there is nothing to license.
