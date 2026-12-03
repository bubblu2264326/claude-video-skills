# Credits

The engine code was written for Aidapt. It starts from our own earlier store demo pipeline
(CDP screencast recorder, fake cursor, event log, zoom camera, Remotion composition), and borrows
ideas, not code, from these open-source projects. Study clones and notes:
`E:\Projects\Resources For Projects\video-skill-research\`.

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

Engines and tools: Remotion (company licence, see remotion.dev/license), Playwright (Apache 2.0),
ffmpeg, Chatterbox TTS (MIT) through the voice-clone skill, rough.js (MIT) for the sketch style,
Caveat font (SIL OFL, loaded from Google Fonts at render). Sound effects and music beds are made
by `engine/sound.py` from code, so there is nothing to license.
