#!/usr/bin/env python3
"""Build contact sheets and measurements that help the user review a take, a cut or a still.

This script turns a take or a cut into evidence the user (or the director) can scan at a glance:
contact sheets with a time index, first/last frames, per-frame motion and scene-change scores,
waveform and spectrogram images, loudness, silences, audio onsets, and an audio-vs-picture sync map.

Usage:
    python review_prep.py clip <video> --out <dir> [--fps 4] [--dense-fps 8]
    python review_prep.py pair <shotA> <shotB> --out <dir>
    python review_prep.py sync <cut> --out <dir> [--cues cues.csv] [--tolerance-frames 2]
    python review_prep.py still <image>... --out <dir> [--views N]

`still` is for keyframes, character sheets and location plates (one batch of candidates = one pack):
per image a folder with full.jpg (<= 1600 px wide) and, with --views N, viewK.jpg crops each centred
on one figure (columns that differ from the background, split into N runs; equal strips as fallback).

cues.csv columns: name,time_s[,kind]   (kind e.g. hit, cue_in, cue_out, silence_in)

Requires ffmpeg and ffprobe on PATH. Standard library only. Never modifies the source file.
"""
import argparse
import array
import csv
import json
import math
import os
import re
import shutil
import subprocess
import sys

COLS, ROWS = 6, 6  # cells per contact sheet


def run(cmd, capture=True):
    p = subprocess.run(cmd, stdout=subprocess.PIPE if capture else None, stderr=subprocess.PIPE)
    if p.returncode != 0:
        raise RuntimeError("command failed: %s\n%s" % (" ".join(cmd), p.stderr.decode(errors="replace")[-2000:]))
    return p


def probe(path):
    out = run(["ffprobe", "-v", "error", "-print_format", "json", "-show_streams", "-show_format", path]).stdout
    info = json.loads(out)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    a = [s for s in info["streams"] if s["codec_type"] == "audio"]
    num, den = (v.get("avg_frame_rate") or "0/1").split("/") if v else ("0", "1")
    fps = float(num) / float(den) if v and float(den) else 0.0
    dur = float(info["format"].get("duration", 0) or 0)
    return {
        "file": os.path.abspath(path),
        "duration_s": round(dur, 3),
        "fps": round(fps, 3),
        "width": v and v.get("width"),
        "height": v and v.get("height"),
        "is_image": bool(v) and dur == 0,
        "audio_streams": [{"codec": s.get("codec_name"), "channels": s.get("channels"),
                           "sample_rate": s.get("sample_rate")} for s in a],
    }


# ---------- picture ----------

def frames(path, out, meta, fps, tag):
    """Contact sheets of COLSxROWS cells at `fps`, plus an index mapping sheet cell -> time."""
    pattern = os.path.join(out, "sheet_%s_%%02d.jpg" % tag)
    vf = "fps=%s,scale=320:-2,tile=%dx%d:padding=4:color=black" % (fps, COLS, ROWS)
    run(["ffmpeg", "-v", "error", "-y", "-i", path, "-vf", vf, "-q:v", "3", pattern])
    n = max(1, int(math.ceil(meta["duration_s"] * fps)))
    idx = os.path.join(out, "sheet_%s_index.csv" % tag)
    with open(idx, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["sheet", "cell_row", "cell_col", "frame_no", "time_s"])
        for k in range(n):
            sheet, cell = divmod(k, COLS * ROWS)
            r, c = divmod(cell, COLS)
            w.writerow(["sheet_%s_%02d.jpg" % (tag, sheet + 1), r + 1, c + 1, k, round(k / fps, 3)])
    return n


def first_last(path, out):
    run(["ffmpeg", "-v", "error", "-y", "-i", path, "-frames:v", "1", os.path.join(out, "first.png")])
    run(["ffmpeg", "-v", "error", "-y", "-sseof", "-0.1", "-i", path, "-update", "1", "-frames:v", "1",
         os.path.join(out, "last.png")])


def motion(path, out):
    """Per-frame luma difference (YDIF) and scene-change score -> motion.csv; returns rows."""
    txt = os.path.join(out, "_motion.txt")
    # metadata=print writes every key of every frame; the path is escaped for the filter graph
    esc = txt.replace("\\", "/").replace(":", "\\:")
    run(["ffmpeg", "-v", "error", "-y", "-i", path, "-an", "-vf",
         "signalstats,scdet=threshold=10,metadata=mode=print:file='%s'" % esc, "-f", "null", "-"])
    rows, cur = [], None
    with open(txt, encoding="utf-8", errors="replace") as f:
        for line in f:
            m = re.match(r"frame:(\d+)\s+pts:\S+\s+pts_time:([\d.]+)", line)
            if m:
                cur = {"frame": int(m.group(1)), "time_s": float(m.group(2)), "ydif": 0.0, "scene": 0.0}
                rows.append(cur)
                continue
            if cur is None:
                continue
            if line.startswith("lavfi.signalstats.YDIF="):
                cur["ydif"] = float(line.split("=", 1)[1])
            elif line.startswith("lavfi.scd.score="):
                cur["scene"] = float(line.split("=", 1)[1])
    os.remove(txt)
    with open(os.path.join(out, "motion.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["frame", "time_s", "ydif", "scene"])
        w.writeheader()
        w.writerows(rows)
    return rows


def visual_events(rows, fps):
    """Cuts (scene score) and motion peaks (YDIF local maxima > mean + 2 sd)."""
    ev = []
    if not rows:
        return ev
    ys = [r["ydif"] for r in rows]
    mean = sum(ys) / len(ys)
    sd = math.sqrt(sum((y - mean) ** 2 for y in ys) / len(ys)) or 1e-9
    for i, r in enumerate(rows):
        if r["scene"] >= 10:
            ev.append({"time_s": r["time_s"], "kind": "cut", "score": round(r["scene"], 1)})
        elif 0 < i < len(rows) - 1 and r["ydif"] > mean + 2 * sd and r["ydif"] >= rows[i - 1]["ydif"] \
                and r["ydif"] >= rows[i + 1]["ydif"]:
            ev.append({"time_s": r["time_s"], "kind": "motion_peak", "score": round((r["ydif"] - mean) / sd, 1)})
    return ev


# ---------- sound ----------

def audio_images(path, out):
    run(["ffmpeg", "-v", "error", "-y", "-i", path, "-filter_complex",
         "aformat=channel_layouts=mono,showwavespic=s=1600x240:colors=white", "-frames:v", "1",
         os.path.join(out, "wave.png")])
    run(["ffmpeg", "-v", "error", "-y", "-i", path, "-lavfi",
         "aformat=channel_layouts=mono,showspectrumpic=s=1600x512:legend=1:scale=log", "-frames:v", "1",
         os.path.join(out, "spectrum.png")])


def loudness(path):
    err = run(["ffmpeg", "-v", "info", "-nostats", "-i", path, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]
              ).stderr.decode(errors="replace")
    summ = err[err.rfind("Summary:"):] if "Summary:" in err else err
    def grab(label):
        m = re.search(label + r"\s*:\s*(-?[\d.]+|-inf)", summ)
        return None if not m or m.group(1) == "-inf" else float(m.group(1))
    return {"integrated_lufs": grab("I"), "lra_lu": grab("LRA"), "true_peak_dbfs": grab("Peak")}


def silences(path, noise_db=-50, min_d=0.3):
    err = run(["ffmpeg", "-v", "info", "-nostats", "-i", path, "-vn", "-af",
               "silencedetect=noise=%ddB:d=%s" % (noise_db, min_d), "-f", "null", "-"]).stderr.decode(errors="replace")
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    return [{"start_s": round(max(0.0, s), 3), "end_s": round(e, 3) if i < len(ends) else None}
            for i, (s, e) in enumerate(zip(starts, ends + [None] * (len(starts) - len(ends))))]


def onsets(path, sr=11025, hop_s=0.01, rise_db=6.0, floor_db=-45.0, min_gap_s=0.08):
    """Energy-rise onsets: frame RMS in dB jumps > rise_db above the previous 50 ms, above floor_db."""
    pcm = run(["ffmpeg", "-v", "error", "-i", path, "-vn", "-ac", "1", "-ar", str(sr), "-f", "s16le", "-"]).stdout
    a = array.array("h")
    a.frombytes(pcm[: len(pcm) // 2 * 2])
    if sys.byteorder == "big":
        a.byteswap()
    hop = max(1, int(sr * hop_s))
    db = []
    for i in range(0, len(a) - hop + 1, hop):
        seg = a[i:i + hop]
        rms = math.sqrt(sum(x * x for x in seg) / hop) / 32768.0
        db.append(20 * math.log10(rms) if rms > 0 else -120.0)
    out, last = [], -1e9
    for i in range(5, len(db)):
        prev = sum(db[i - 5:i]) / 5
        t = i * hop_s
        if db[i] > floor_db and db[i] - prev >= rise_db and t - last >= min_gap_s:
            out.append({"time_s": round(t, 3), "level_db": round(db[i], 1), "rise_db": round(db[i] - prev, 1)})
            last = t
    return out


# ---------- commands ----------

def cmd_clip(args):
    os.makedirs(args.out, exist_ok=True)
    meta = probe(args.video)
    first_last(args.video, args.out)
    if meta["is_image"]:
        shutil.copyfile(os.path.join(args.out, "first.png"), os.path.join(args.out, "image.png"))
        json.dump(meta, open(os.path.join(args.out, "meta.json"), "w"), indent=2)
        print("image: first.png / image.png written to", args.out)
        return meta, [], None
    meta["sheets"] = {"%sfps" % args.fps: frames(args.video, args.out, meta, args.fps, "%sfps" % args.fps)}
    if meta["duration_s"] <= 5 or args.force_dense:
        meta["sheets"]["%sfps" % args.dense_fps] = frames(args.video, args.out, meta, args.dense_fps,
                                                          "%sfps" % args.dense_fps)
    rows = motion(args.video, args.out)
    ev = visual_events(rows, meta["fps"])
    audio = None
    if meta["audio_streams"]:
        audio_images(args.video, args.out)
        audio = {"loudness": loudness(args.video), "silences": silences(args.video), "onsets": onsets(args.video)}
        json.dump(audio, open(os.path.join(args.out, "audio.json"), "w"), indent=2)
    meta["visual_events"] = ev
    json.dump(meta, open(os.path.join(args.out, "meta.json"), "w"), indent=2)
    print("clip pack:", args.out, "| %.2fs @ %s fps | sheets %s | audio %s | %d visual events"
          % (meta["duration_s"], meta["fps"], meta["sheets"], "yes" if audio else "NO AUDIO", len(ev)))
    return meta, ev, audio


def cmd_pair(args):
    os.makedirs(args.out, exist_ok=True)
    for tag, src in (("A", args.shot_a), ("B", args.shot_b)):
        sub = argparse.Namespace(video=src, out=os.path.join(args.out, tag), fps=4, dense_fps=8, force_dense=False)
        cmd_clip(sub)
    run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(args.out, "A", "last.png"),
         "-i", os.path.join(args.out, "B", "first.png"), "-filter_complex",
         "[0]scale=960:-2[a];[1]scale=960:-2[b];[a][b]hstack=inputs=2", os.path.join(args.out, "A_last__B_first.png")])
    print("pair pack:", args.out, "-> A_last__B_first.png (R3 spatial continuity, R2 consistency)")


def nearest(t, items):
    return min(items, key=lambda e: abs(e["time_s"] - t)) if items else None


def cmd_sync(args):
    os.makedirs(args.out, exist_ok=True)
    meta, ev, audio = cmd_clip(argparse.Namespace(video=args.cut, out=args.out, fps=4, dense_fps=8, force_dense=False))
    fps = meta["fps"] or 24.0
    tol = args.tolerance_frames
    lines = ["# Sync report — %s" % os.path.basename(args.cut), "",
             "fps %.3f · tolerance ±%d frames · audio onsets vs picture events (cuts, motion peaks)" % (fps, tol), ""]
    if not audio:
        lines.append("**NO AUDIO STREAM** — nothing to sync.")
    else:
        on = audio["onsets"]
        lines += ["## Audio onsets → nearest picture event", "",
                  "| onset s | level dB | nearest event | event s | offset frames | in tolerance |", "|---|---|---|---|---|---|"]
        hits = 0
        offs = []
        for o in on:
            e = nearest(o["time_s"], ev)
            if not e:
                lines.append("| %.3f | %.1f | — | — | — | — |" % (o["time_s"], o["level_db"]))
                continue
            off = (o["time_s"] - e["time_s"]) * fps
            offs.append(abs(off))
            ok = abs(off) <= tol
            hits += ok
            lines.append("| %.3f | %.1f | %s | %.3f | %+.1f | %s |" % (o["time_s"], o["level_db"], e["kind"],
                                                                     e["time_s"], off, "yes" if ok else "**NO**"))
        if offs:
            offs.sort()
            lines += ["", "Onsets within tolerance: **%d / %d** · median |offset| %.1f frames"
                      % (hits, len(offs), offs[len(offs) // 2]), "",
                      "Not every onset should sit on a picture event (ambience, music phrases). R4 judges which "
                      "onsets are *hits* (strike, scrape, step, flame catch) and requires those within tolerance."]
        lines += ["", "Loudness: %s" % json.dumps(audio["loudness"]), "",
                  "Silences (≥0.3 s below −50 dB): %s" % json.dumps(audio["silences"])]
    if args.cues:
        lines += ["", "## Planned cues (from %s)" % os.path.basename(args.cues), "",
                  "| cue | kind | planned s | nearest onset s | Δ frames | nearest cut s | Δ frames |", "|---|---|---|---|---|---|---|"]
        cuts = [e for e in ev if e["kind"] == "cut"]
        with open(args.cues, newline="", encoding="utf-8") as f:
            for r in csv.DictReader(f):
                t = float(r["time_s"])
                o = nearest(t, audio["onsets"] if audio else [])
                c = nearest(t, cuts)
                lines.append("| %s | %s | %.3f | %s | %s | %s | %s |" % (
                    r.get("name", ""), r.get("kind", ""), t,
                    "%.3f" % o["time_s"] if o else "—", "%+.1f" % ((o["time_s"] - t) * fps) if o else "—",
                    "%.3f" % c["time_s"] if c else "—", "%+.1f" % ((c["time_s"] - t) * fps) if c else "—"))
    with open(os.path.join(args.out, "sync.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print("sync report:", os.path.join(args.out, "sync.md"))


def figure_runs(path, w, h, n):
    """Return n (x0, x1) column spans in source pixels, each centred on one figure of a sheet."""
    sw = 400
    sh = max(1, int(round(h * sw / float(w))))
    raw = run(["ffmpeg", "-v", "error", "-i", path, "-vf", "scale=%d:%d,format=gray" % (sw, sh),
               "-frames:v", "1", "-f", "rawvideo", "-"]).stdout
    px = array.array("B", raw[: sw * sh])
    row = lambda y: px[y * sw:(y + 1) * sw]
    top = sorted(row(min(2, sh - 1)))
    bg = top[sw // 2]  # background level, read from the top rows
    score = [sum(abs(px[y * sw + x] - bg) for y in range(0, sh, 2)) for x in range(sw)]
    thr = max(score) * 0.15 if score else 0
    runs, x = [], 0
    while x < sw:
        if score[x] > thr:
            s0 = x
            while x < sw and score[x] > thr:
                x += 1
            runs.append([s0, x])
        x += 1
    while len(runs) > n:  # merge the two closest neighbours
        i = min(range(len(runs) - 1), key=lambda k: runs[k + 1][0] - runs[k][1])
        runs[i][1] = runs[i + 1][1]
        del runs[i + 1]
    if len(runs) < n:
        runs = [[k * sw // n, (k + 1) * sw // n] for k in range(n)]
    out, scale = [], w / float(sw)
    for a, b in runs:
        cx = (a + b) / 2.0 * scale
        half = max((b - a) / 2.0 * scale, w / (2.0 * n)) + w / 40.0
        x0, x1 = max(0, int(cx - half)), min(w, int(cx + half))
        out.append((x0, x1))
    return out


def cmd_still(args):
    os.makedirs(args.out, exist_ok=True)
    pack = {}
    for src in args.images:
        meta = probe(src)
        w, h = meta["width"], meta["height"]
        name = os.path.splitext(os.path.basename(src))[0]
        d = os.path.join(args.out, name)
        os.makedirs(d, exist_ok=True)
        run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vf", "scale='min(1600,iw)':-2", "-frames:v", "1",
             "-q:v", "2", os.path.join(d, "full.jpg")])
        entry = {"source": os.path.abspath(src), "size": [w, h]}
        if args.views and args.views > 1:
            spans = figure_runs(src, w, h, args.views)
            for k, (x0, x1) in enumerate(spans, 1):
                run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vf",
                     "crop=%d:%d:%d:0,scale=-2:'min(1100,ih)'" % (x1 - x0, h, x0), "-frames:v", "1",
                     "-q:v", "2", os.path.join(d, "view%d.jpg" % k)])
            entry["views"] = [{"file": "view%d.jpg" % k, "x0": a, "x1": b} for k, (a, b) in enumerate(spans, 1)]
        pack[name] = entry
    json.dump(pack, open(os.path.join(args.out, "meta.json"), "w"), indent=2)
    print("still pack:", args.out, "|", len(pack), "image(s)", "| views %s" % (args.views or 1))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    c = sp.add_parser("clip"); c.add_argument("video"); c.add_argument("--out", required=True)
    c.add_argument("--fps", type=float, default=4); c.add_argument("--dense-fps", type=float, default=8)
    c.add_argument("--force-dense", action="store_true")
    p = sp.add_parser("pair"); p.add_argument("shot_a"); p.add_argument("shot_b"); p.add_argument("--out", required=True)
    s = sp.add_parser("sync"); s.add_argument("cut"); s.add_argument("--out", required=True)
    s.add_argument("--cues"); s.add_argument("--tolerance-frames", type=int, default=2)
    st = sp.add_parser("still"); st.add_argument("images", nargs="+"); st.add_argument("--out", required=True)
    st.add_argument("--views", type=int, default=1)
    args = ap.parse_args()
    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            sys.exit("%s not found on PATH" % tool)
    {"clip": cmd_clip, "pair": cmd_pair, "sync": cmd_sync, "still": cmd_still}[args.cmd](args)


if __name__ == "__main__":
    main()
