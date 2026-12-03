---
name: voice-clone
description: Generate voiceover audio in the user's own cloned voice, locally and free (Chatterbox TTS). Use when the user wants narration, a tutorial or demo voiceover, "say this in my voice", re-voicing lines of a recording, or fixing slips in a recorded video without re-recording. Covers one-time setup, making a voice sample, writing TTS-friendly scripts, batch generation, quality checks and joining audio to a screen recording.
---

# voice-clone

Turns text into speech that sounds like the user, on their own machine. No training: the model
is pre-trained and copies a voice from one 10 to 30 second sample on every run.

Everything below is already decided. Do not research alternatives, do not re-derive the setup,
do not ask the user about engine, Python version or folders. Follow the steps.

## Fixed decisions

| Thing | Value |
|---|---|
| Engine | Chatterbox TTS (open source, MIT), English |
| Python | 3.11 in its own venv via `uv` (the system Python, e.g. 3.14, is too new) |
| Home folder `VOICE_CLONE_HOME` | `E:/Projects/voice-cloning` on this machine; on another machine `~/voice-cloning` unless the user names one |
| Contents | `.venv`, `.python`, `.cache` (model ~3 GB), `my-voice.wav`, `output/`. Total ~5 GB |
| Scripts | in this skill: `scripts/setup.sh`, `scripts/make_sample.sh`, `scripts/speak.py`. Run them from here, never copy or rewrite them |
| Device | Picked automatically: CUDA GPU with 5 GB+, Apple MPS, else CPU. CPU is fine |
| Speed (CPU laptop) | ~1 min per line (measured 40 to 90 s), plus ~1 min model load per run, ~3 to 4 GB RAM. 8 min of narration ≈ 60 lines ≈ 1 hour |
| Quality check | Built in: `faster-whisper` (base) listens to every new clip and flags missing words |

Below, `SK` = this skill's folder (`~/.claude/skills/voice-clone`) and `PY` =
`$VOICE_CLONE_HOME/.venv/Scripts/python.exe` (Windows) or `.venv/bin/python` (mac/Linux).

## Consent rule

Only clone the voice of the user themselves, or a person who has clearly agreed. Never a public
figure, client or colleague without their say-so. If the audio is for a client, mention once that
it is AI-generated speech so the user can decide whether to disclose it.

## Step 0: check what exists (one command, always first)

```bash
H="${VOICE_CLONE_HOME:-E:/Projects/voice-cloning}"; ls "$H/.venv" >/dev/null 2>&1 && echo ENV_OK || echo NO_ENV; ls -la "$H/my-voice.wav" 2>/dev/null || echo NO_SAMPLE
```
- `ENV_OK` + sample present: go to Step 3.
- `NO_ENV`: Step 1. `NO_SAMPLE`: Step 2.

## Step 1: setup (only if NO_ENV)

Tell the user first: ~5 GB disk, 15 to 30 min (mostly downloads), installs only inside the home
folder. Then run in the background and wait for the completion notification (do not poll):
```bash
bash "$SK/scripts/setup.sh" "$H"
```
It ends with `SETUP DONE`. Known errors are in Troubleshooting.

## Step 2: voice sample (only if NO_SAMPLE or the user wants a new one)

A good sample decides quality. Rules: 10 to 30 s, only the user talking, natural pace, no music,
no keyboard noise, no long pauses. 20 to 25 s is the sweet spot.
- From a video or recording the user has: pick a fluent stretch (if a transcript with timestamps
  exists, choose from it; the intro of a talk is usually cleanest), then
  `bash "$SK/scripts/make_sample.sh" "<input file>" <start_seconds> 25`
- No recording: ask the user to record ~25 s of themselves talking normally (phone voice memo is
  fine) and pass that file the same way.
The old sample is kept as `my-voice.bak.wav`.

## Step 3: write the script for speech

Write `script.txt` in the project (or `$H/output/<name>/script.txt`): **one clip per line**,
`#` lines are notes and are skipped, and a line with only `---` marks a section break (1 s pause
when joining; normal gap between lines is 0.3 s). Write for the ear:
- Write it like a person talking on YouTube, not a list: "you", contractions, linking words
  ("now", "and here's the thing", "remember the..."), so joined clips flow as one voice.
- One or two short sentences per line (under ~250 characters). Each line becomes one clip, which
  makes fixing a single line cheap.
- Spell out what a reader would say: `KES 400` → `four hundred shillings`, `2026-11-24` →
  `the twenty fourth of November`, `8.5 km` → `eight and a half kilometres`, `%` → `percent`.
- Acronyms read as letters get spaces or dots if the model mispronounces them: `B A`, `A I`.
  Keep product names as the user says them.
- No markdown, emoji, brackets, slashes or URLs. Use commas for small pauses; a new line for a
  bigger one.
- Use the exact terms of the product or client (check their UI or docs; do not invent names).
Show the script to the user and get an OK before generating. Lines are cheap to change now and
slow to regenerate later.

## Step 4: generate

Estimate time out loud (lines × 1 min on CPU), then run in the background:
```bash
export VOICE_CLONE_HOME="$H"
"$PY" -I "$SK/scripts/speak.py" --file script.txt --out "$H/output/<name>" --join "<name>-full.wav"
```
Single line: `--text "..." --name hello` (writes `$H/output/hello.wav`).
Runs resume: existing clips are skipped, so a stopped run continues where it left off.
Wait for the notification. Do not poll, sleep or read the log while it runs.

## Step 5: check, fix, hand over

- The run transcribes each new clip and prints `FLAG nnn: missing words: ...` when the speech
  dropped words (or `odd pace` for extreme speed). Read only the FLAG lines; no FLAG means every
  word was spoken. Numbers are ignored in the check (spoken "four hundred" is heard as "400").
  `manifest.csv` has a `heard` column if you need to see what a flagged clip actually says.
- Regenerate flagged or disliked lines only:
  `"$PY" -I "$SK/scripts/speak.py" --file script.txt --out <dir> --only 4,7 --force --seed 7 --join <name>-full.wav`
  A different `--seed` gives a different take. Edit the line text first if a word is misread.
- Tone controls: `--exaggeration 0.3` calmer/flatter, `0.7` livelier. `--cfg 0.3` slower pace.
  Change one at a time on one test line before a full run.
- Open the result for the user (Windows: `cmd //c start "" "<file.wav>"`) and ask them to listen.
  You cannot judge how it sounds; the user is the check.

## Step 6 (optional): put it under a screen recording

The user records the screen silently while following the script, then:
```bash
ffmpeg -i screen.mp4 -i <name>-full.wav -map 0:v -map 1:a -c:v copy -c:a aac -shortest final.mp4
```
For per-scene sync, give the user the clip list with durations (`manifest.csv`, seconds column)
so they know how long to stay on each screen.

## Troubleshooting (known, already solved)

| Symptom | Fix |
|---|---|
| `No module named 'pkg_resources'` / `'NoneType' object is not callable` at watermarker | `uv pip install --python "$PY" "setuptools<81"` |
| Install fails on Python 3.13/3.14 | You used the system Python. Use the venv from setup.sh (3.11) |
| Clip cuts off early or skips words | Line too long or odd symbols: shorten, spell out, regenerate with `--only N --force` |
| Wrong accent or does not sound like the user | Better sample: longer (25 s), cleaner, one steady speaker. Redo Step 2 |
| Robotic or monotone | `--exaggeration 0.6` to `0.7` |
| Out of memory / very slow | Close heavy apps (emulators, browsers with many tabs). GPUs under 5 GB are skipped on purpose |
| First run slow | It is downloading ~3 GB once into `$H/.cache/huggingface` |
| `NOTE: faster-whisper not installed` | `uv pip install --python "$PY" faster-whisper` (older setups); or pass `--no-verify` |
| Mispronounced word (name, brand, acronym) | Respell it the way it sounds in that line (`Acmeco` → `Ack me co`), regenerate that line |

## Do not

- Do not install anything outside the home folder, or into the system Python.
- Do not start generation without telling the user the time estimate.
- Do not regenerate the whole script to fix one line.
- Do not read `.wav` files with the Read tool or transcribe outputs to "check" them unless the user
  asks; it wastes tokens and tells you little.
