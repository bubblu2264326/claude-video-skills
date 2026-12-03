"""Speak text in a cloned voice (Chatterbox TTS). Bundled with the voice-clone skill.

Examples:
  python speak.py --text "Hello there." --name hello
  python speak.py --file script.txt --out output/demo --join demo-full.wav
  python speak.py --file script.txt --out output/demo --only 4,7 --force --seed 7

script.txt: one clip per line. Blank lines and lines starting with # are skipped.
A line with only --- marks a section break (longer pause when joining).
Clips are numbered by line order (001.wav, 002.wav, ...). Existing clips are skipped
unless --force, so a stopped run resumes where it left off.
Each new clip is transcribed with Whisper; clips with missing words print a FLAG line.
Writes manifest.csv (clip, seconds, flag, what was heard, text) next to the clips.
"""
import argparse, csv, os, re, sys, time

def home_dir():
    for cand in (os.environ.get("VOICE_CLONE_HOME"), "E:/Projects/voice-cloning",
                 os.path.join(os.path.expanduser("~"), "voice-cloning")):
        if cand and os.path.isdir(cand):
            return cand
    sys.exit("VOICE_CLONE_HOME not found. Run the skill's setup.sh first.")

HOME = home_dir()
os.environ.setdefault("HF_HOME", os.path.join(HOME, ".cache", "huggingface"))

p = argparse.ArgumentParser()
src = p.add_mutually_exclusive_group(required=True)
src.add_argument("--text"); src.add_argument("--file")
p.add_argument("--name", default="out", help="file name for --text (no extension)")
p.add_argument("--out", default=os.path.join(HOME, "output"))
p.add_argument("--voice", default=os.path.join(HOME, "my-voice.wav"))
p.add_argument("--exaggeration", type=float, default=0.5, help="0.25 flat .. 0.5 natural .. 0.8 lively")
p.add_argument("--cfg", type=float, default=0.5, help="lower (0.3) = slower, calmer pace")
p.add_argument("--seed", type=int, default=42)
p.add_argument("--only", help="comma list of clip numbers to (re)generate, e.g. 4,7")
p.add_argument("--force", action="store_true", help="overwrite existing clips")
p.add_argument("--join", help="after generating, join all clips into this wav (inside --out)")
p.add_argument("--gap", type=float, default=0.3, help="seconds of silence between joined clips")
p.add_argument("--section-gap", type=float, default=1.0, help="silence at a --- line in the script")
p.add_argument("--no-verify", action="store_true", help="skip the Whisper listening check")
a = p.parse_args()

if not os.path.isfile(a.voice):
    sys.exit(f"Voice sample missing: {a.voice}. Make one with make_sample.sh.")
os.makedirs(a.out, exist_ok=True)

breaks = set()
if a.text:
    items = [(a.name, a.text.strip())]
else:
    items = []
    for l in (l.strip() for l in open(a.file, encoding="utf-8")):
        if not l or l.startswith("#"):
            continue
        if l == "---":  # section break: longer pause before the next clip when joining
            breaks.add(f"{len(items) + 1:03d}")
            continue
        items.append((f"{len(items) + 1:03d}", l))
items_all = list(items)  # join + manifest always cover every line
if a.only:
    keep = {f"{int(n):03d}" for n in a.only.split(",")}
    items = [it for it in items if it[0] in keep]

todo = [(n, t) for n, t in items if a.force or not os.path.exists(os.path.join(a.out, n + ".wav"))]
print(f"{len(items)} clips, {len(todo)} to generate, out={a.out}", flush=True)

import torch, torchaudio as ta
sr = None
if todo:
    from chatterbox.tts import ChatterboxTTS
    device = "cuda" if torch.cuda.is_available() and torch.cuda.get_device_properties(0).total_memory > 5e9 \
        else ("mps" if torch.backends.mps.is_available() else "cpu")
    print("device:", device, flush=True)
    model = ChatterboxTTS.from_pretrained(device=device)
    sr = model.sr

    def chunks(text, limit=280):  # long lines get split at sentence ends; model drifts past ~300 chars
        if len(text) <= limit:
            return [text]
        out, cur = [], ""
        for s in re.split(r"(?<=[.!?])\s+", text):
            if cur and len(cur) + len(s) > limit:
                out.append(cur); cur = s
            else:
                cur = f"{cur} {s}".strip()
        return out + ([cur] if cur else [])

    for n, text in todo:
        t0 = time.time()
        torch.manual_seed(a.seed)
        parts = [model.generate(c, audio_prompt_path=a.voice, exaggeration=a.exaggeration, cfg_weight=a.cfg)
                 for c in chunks(text)]
        gap = torch.zeros(1, int(sr * 0.2))
        wav = parts[0] if len(parts) == 1 else torch.cat([x for pr in parts for x in (pr, gap)][:-1], dim=1)
        ta.save(os.path.join(a.out, n + ".wav"), wav, sr)
        print(f"saved {n}.wav ({wav.shape[1]/sr:.1f}s, took {time.time()-t0:.0f}s)", flush=True)

# Check: listen to each clip made this run with Whisper and flag missing words.
# Number words / digits are ignored ("four hundred" is heard as "400").
NUM = set("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen "
          "sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety "
          "hundred thousand million and point".split())
norm = lambda s: [w for w in re.findall(r"[a-z']+", s.lower()) if w not in NUM]
heard = {}
if todo and not a.no_verify:
    try:
        from faster_whisper import WhisperModel
        wm = WhisperModel("base", device="cpu", compute_type="int8",
                          download_root=os.path.join(HOME, ".cache", "whisper"))
        for n, _ in todo:
            segs, _ = wm.transcribe(os.path.join(a.out, n + ".wav"), language="en")
            heard[n] = " ".join(s.text.strip() for s in segs)
    except ImportError:
        print("NOTE: faster-whisper not installed, skipping the listening check", flush=True)

# manifest for every clip in the set (all lines, not only the ones made this run)
all_items = items_all
rows = []
for n, text in all_items:
    path = os.path.join(a.out, n + ".wav")
    if not os.path.exists(path):
        continue
    info = ta.info(path)
    secs = info.num_frames / info.sample_rate
    flag = ""
    if n in heard:
        want, got = norm(text), set(norm(heard[n]))
        missing = [w for w in want if w not in got]
        if want and len(missing) / len(want) > 0.2:
            flag = "missing words: " + " ".join(missing[:8])
    words = len(text.split())
    if not flag and secs and (words / secs > 5 or words / secs < 1):
        flag = "odd pace, give it a listen"
    rows.append([n, f"{secs:.1f}", words, flag, heard.get(n, ""), text])
    if flag:
        print(f"FLAG {n}: {flag} ({secs:.1f}s)", flush=True)
if not a.text:
    with open(os.path.join(a.out, "manifest.csv"), "w", newline="", encoding="utf-8") as f:
        csv.writer(f).writerows([["clip", "seconds", "words", "flag", "heard", "text"], *rows])

if a.join and rows:
    clips = [ta.load(os.path.join(a.out, r[0] + ".wav")) for r in rows]
    sr = clips[0][1]
    pieces = []
    for r, (w, _) in zip(rows, clips):
        if pieces:
            pieces.append(torch.zeros(1, int(sr * (a.section_gap if r[0] in breaks else a.gap))))
        pieces.append(w)
    full = torch.cat(pieces, dim=1)
    out = os.path.join(a.out, a.join)
    ta.save(out, full, sr)
    print(f"joined {len(rows)} clips -> {out} ({full.shape[1]/sr/60:.1f} min)", flush=True)
print("done", flush=True)
