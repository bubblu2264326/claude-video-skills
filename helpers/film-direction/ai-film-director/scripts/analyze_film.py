#!/usr/bin/env python3
"""Measure a reference film: shots, pacing, contact sheets, loudness curve, subtitle strips.

Usage:
    python analyze_film.py <video-file-or-URL> <output-dir> [--threshold 0.10] [--subs]

Requires ffmpeg/ffprobe on PATH. A URL needs yt-dlp (pip install yt-dlp).
Standard library only. Writes into <output-dir>:
    ref.mp4 (if downloaded), shots.json, frames/sheet_N.jpg, subs/strip_N.jpg (--subs), report.md
Then read report.md and the sheets to write the structure/sound/visual analysis.
"""
import argparse, array, json, math, os, platform, shutil, subprocess, sys


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, **kw)


def font_opt():
    """drawtext needs an explicit font file on Windows; fontconfig handles it elsewhere."""
    if platform.system() == "Windows":
        for f in ("arialbd.ttf", "arial.ttf", "segoeui.ttf"):
            p = os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts", f)
            if os.path.exists(p):
                return "fontfile='" + p.replace("\\", "/").replace(":", "\\:") + "':"
    return ""


def duration(src):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "csv=p=0", src], capture_output=True, text=True).stdout
    return float(out.strip())


def detect_cuts(src, threshold):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-filter:v",
                        f"select='gt(scene,{threshold})',showinfo", "-f", "null", "-"],
                       capture_output=True, text=True, errors="replace")
    cuts = []
    for line in p.stderr.splitlines():
        if "pts_time:" in line:
            cuts.append(float(line.split("pts_time:")[1].split()[0]))
    merged = []
    for c in cuts:  # flashes/glitch transitions produce clusters of cuts
        if not merged or c - merged[-1] >= 0.6:
            merged.append(c)
    return merged


def mmss(t):
    return f"{int(t // 60)}:{int(t % 60):02d}"


def contact_sheets(src, shots, out, font):
    fd = os.path.join(out, "frames"); os.makedirs(fd, exist_ok=True)
    for s in shots:
        t = s["start"] + s["dur"] / 2
        label = f"{s['n']}  {mmss(s['start'])}".replace(":", "m")
        run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", src, "-frames:v", "1", "-vf",
             f"scale=384:-2,drawtext={font}text='{label}':x=6:y=6:fontsize=22:fontcolor=yellow:"
             "box=1:boxcolor=black@0.6", "-q:v", "4", os.path.join(fd, f"L_{s['n']:03d}.jpg")])
    run(["ffmpeg", "-v", "error", "-y", "-framerate", "1", "-i", os.path.join(fd, "L_%03d.jpg"),
         "-vf", "tile=5x5:padding=4", "-q:v", "3", os.path.join(fd, "sheet_%d.jpg")])


def subtitle_strips(src, out, font):
    sd = os.path.join(out, "subs"); os.makedirs(sd, exist_ok=True)
    run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vf",
         "fps=1/1.5,crop=iw:ih*0.16:0:ih*0.82,scale=900:-2,"
         f"drawtext={font}text='%{{pts\\:hms}}':x=4:y=4:fontsize=18:fontcolor=yellow:box=1:boxcolor=black",
         os.path.join(sd, "x_%04d.jpg")])
    run(["ffmpeg", "-v", "error", "-y", "-framerate", "1", "-i", os.path.join(sd, "x_%04d.jpg"),
         "-vf", "tile=2x24:padding=2", "-q:v", "3", os.path.join(sd, "strip_%d.jpg")])


def loudness(src, window=3):
    sr = 8000
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(sr),
                          "-f", "s16le", "-"], capture_output=True).stdout
    a = array.array("h"); a.frombytes(raw)
    if sys.byteorder == "big":
        a.byteswap()
    rows, w = [], sr * window
    for i in range(0, len(a), w):
        seg = a[i:i + w]
        if not seg:
            break
        rms = math.sqrt(sum(x * x for x in seg) / len(seg)) / 32768
        db = 20 * math.log10(rms) if rms > 0 else -90.0
        zc = sum(1 for j in range(1, len(seg)) if (seg[j - 1] < 0) != (seg[j] < 0)) / len(seg) * sr / 2
        rows.append((i / sr, db, zc))
    return rows


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("source"); ap.add_argument("outdir")
    ap.add_argument("--threshold", type=float, default=0.10, help="scene-change threshold (0.10 catches soft cuts)")
    ap.add_argument("--subs", action="store_true", help="also extract burned-in subtitle strips")
    args = ap.parse_args()
    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            sys.exit(f"{tool} not found on PATH")
    os.makedirs(args.outdir, exist_ok=True)
    src = args.source
    if src.startswith(("http://", "https://")):
        run([sys.executable, "-m", "yt_dlp", "-f", "bv*[height<=1080]+ba/b", "--merge-output-format", "mp4",
             "--write-info-json", "-o", os.path.join(args.outdir, "ref.%(ext)s"), src])
        src = os.path.join(args.outdir, "ref.mp4")

    dur = duration(src)
    bounds = [0.0] + detect_cuts(src, args.threshold) + [dur]
    shots = [{"n": i + 1, "start": round(a, 2), "end": round(b, 2), "dur": round(b - a, 2)}
             for i, (a, b) in enumerate(zip(bounds, bounds[1:])) if b - a > 0.05]
    with open(os.path.join(args.outdir, "shots.json"), "w") as f:
        json.dump(shots, f, indent=1)

    font = font_opt()
    contact_sheets(src, shots, args.outdir, font)
    if args.subs:
        subtitle_strips(src, args.outdir, font)
    loud = loudness(src)

    durs = [s["dur"] for s in shots]
    longest = sorted(shots, key=lambda s: -s["dur"])[:6]
    lines = [f"# Film measurement — {os.path.basename(src)}", "",
             f"- Runtime: {mmss(dur)} ({dur:.1f} s)", f"- Shots: {len(shots)}",
             f"- Average shot length: {dur / len(shots):.1f} s",
             f"- Shots <= 2 s: {sum(d <= 2 for d in durs)} · 2-6 s: {sum(2 < d <= 6 for d in durs)} · > 6 s: {sum(d > 6 for d in durs)}",
             "", "## Longest shots (where the film spends its attention)", ""]
    lines += [f"- #{s['n']} at {mmss(s['start'])}: {s['dur']:.1f} s" for s in longest]
    lines += ["", "## Loudness curve (3 s windows; zcr high = noise/rain, low = bass/tonal)", "",
              "| Time | dB | zcr Hz | Level | Note |", "|---|---|---|---|---|"]
    prev = None
    for t, db, zc in loud:
        note = ""
        if prev is not None and db - prev >= 8:
            note = "JUMP (entry?)"
        elif prev is not None and prev - db >= 8:
            note = "DROP (silence/black?)"
        lines.append(f"| {mmss(t)} | {db:.1f} | {zc:.0f} | {'#' * max(0, int((db + 60) / 1.5))} | {note} |")
        prev = db
    lines += ["", "## Shot list", "", "| # | Start | Dur |", "|---|---|---|"]
    lines += [f"| {s['n']} | {mmss(s['start'])} | {s['dur']:.1f} |" for s in shots]
    with open(os.path.join(args.outdir, "report.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"{len(shots)} shots, ASL {dur / len(shots):.1f}s -> {os.path.join(args.outdir, 'report.md')}")


if __name__ == "__main__":
    main()
