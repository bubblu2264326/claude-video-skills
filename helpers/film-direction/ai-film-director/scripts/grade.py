#!/usr/bin/env python3
"""Colour finishing for AI-generated clips: measure, shot-match, build look LUTs, deflicker,
deband, grain, and render a tagged Rec.709 master.

Usage:
    python grade.py presets
    python grade.py stats  <clip-or-image> [...] [--anchor x,y,w,h] [--json out.json]
    python grade.py look   (--preset NAME | --params look.json) --out look.cube [--mix 0.8]
    python grade.py match  <reference> <clip> --out match.cube [--strength 0.8]
                           [--ref-anchor x,y,w,h] [--anchor x,y,w,h]
    python grade.py apply  <clip> --out graded.mov [--lut a.cube --lut b.cube ...]
                           [--deflicker] [--deband] [--grain 0-30] [--scale 1920x1080] [--h264]
    python grade.py batch  <clip-dir> --ref <reference> --out <dir> [--look look.cube]
                           [--strength 0.8] [--ref-anchor ...] [--anchor ...]
                           [--deflicker] [--deband] [--grain N] [--scale WxH] [--h264]
    python grade.py sheet  <clip-or-image> [...] --out sheet.jpg [--cols 4]

Anchors are normalised regions (0-1) of the frame, e.g. 0.4,0.3,0.2,0.3 = the hero's torso.
Matching on an anchor (one material that must read the same in every shot) beats matching
the whole frame, which drags every shot toward the same average.

Order of operations in `apply` (fixed, do not reorder):
    decode (Rec.709 matrix forced) -> deflicker -> upscale -> 16-bit RGB -> deband
    -> LUTs in the order given (shot match first, look second) -> 10-bit YUV -> luma grain
    -> encode with bt709 tags. Source metadata is carried over; pixels are never cropped,
    so watermarks survive.

Requires ffmpeg/ffprobe on PATH. Standard library only. Colour math is display-referred
Rec.709 / gamma 2.4, which is what Seedance, Veo, Kling, Runway and Sora-class models output.
"""
import argparse, json, math, os, platform, shutil, subprocess, sys, tempfile

LUT_SIZE = 33
VIDEO_EXT = (".mp4", ".mov", ".mkv", ".webm", ".m4v")
IMAGE_EXT = (".png", ".jpg", ".jpeg", ".webp", ".tif", ".tiff")
KR, KG, KB = 0.2126, 0.7152, 0.0722  # Rec.709 luma weights

# Restrained presets. Every value is small on purpose: a look should survive being stacked
# on top of a shot match without falling apart. Push with --mix or a params file, not here.
PRESETS = {
    "neutral": {
        "_about": "Finishing only: rolled highlights, a touch less saturation than AI defaults.",
        "shoulder": 0.3, "saturation": 0.95,
    },
    "film-warm": {
        "_about": "Warm highlights, cool shadows, soft shoulder, faintly lifted blacks. Drama default.",
        "temperature": 0.12, "contrast": 1.08,
        "split_shadows": [-0.01, 0.0, 0.015], "split_highlights": [0.02, 0.008, -0.012],
        "shoulder": 0.4, "black_floor": 0.015, "saturation": 0.92, "shadow_desat": 0.3,
    },
    "memory-gold": {
        "_about": "Flashback / nostalgia: milky blacks, golden highlights, low contrast.",
        "temperature": 0.28, "contrast": 0.94, "black_floor": 0.04,
        "split_highlights": [0.03, 0.015, -0.02], "saturation": 0.85, "shoulder": 0.5,
    },
    "firelight": {
        "_about": "Flame or candle as the only source: deep warm falloff, desaturated shadows.",
        "temperature": 0.2, "contrast": 1.14, "split_shadows": [0.004, -0.004, 0.006],
        "saturation": 0.9, "shadow_desat": 0.45, "shoulder": 0.5,
    },
    "night-blue": {
        "_about": "Night-for-night: cool, low saturation, shadow detail kept, highlights soft.",
        "exposure": -0.15, "temperature": -0.22, "contrast": 1.1,
        "split_shadows": [-0.01, 0.0, 0.03], "saturation": 0.8, "shadow_desat": 0.5,
        "shoulder": 0.3,
    },
    "teal-orange": {
        "_about": "The blockbuster split, kept restrained so skin and wood stay natural.",
        "contrast": 1.08, "split_shadows": [-0.015, 0.005, 0.02],
        "split_highlights": [0.025, 0.01, -0.015], "saturation": 0.95, "shoulder": 0.35,
    },
    "bleach-bypass": {
        "_about": "Silver retention: hard contrast, very low saturation. Industrial, war, grief.",
        "contrast": 1.25, "saturation": 0.55, "shadow_desat": 0.2, "shoulder": 0.3,
    },
    "noir-mono": {
        "_about": "Black and white with a printed toe and shoulder.",
        "contrast": 1.2, "saturation": 0.0, "shoulder": 0.3, "black_floor": 0.01,
    },
}


# ---------------------------------------------------------------- ffmpeg helpers

def need(tool):
    if not shutil.which(tool):
        sys.exit(f"{tool} not found on PATH")


def run(cmd):
    p = subprocess.run(cmd, capture_output=True, text=True, errors="replace")
    if p.returncode:
        sys.exit("ffmpeg failed:\n" + " ".join(cmd) + "\n" + p.stderr[-2000:])
    return p


def is_image(path):
    return path.lower().endswith(IMAGE_EXT)


def probe(path):
    out = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
               "stream=width,height,pix_fmt,color_space,color_transfer,color_primaries,color_range"
               ":format=duration", "-of", "json", path]).stdout
    j = json.loads(out)
    s = j["streams"][0]
    d = j.get("format", {}).get("duration")
    s["duration"] = float(d) if d not in (None, "N/A") and not is_image(path) else 0.0
    return s


def crop_expr(anchor):
    if not anchor:
        return ""
    x, y, w, h = anchor
    return f"crop=iw*{w}:ih*{h}:iw*{x}:ih*{y},"


def rgb_scale(w, h):
    # Force the Rec.709 matrix: untagged AI clips otherwise decode with the BT.601 matrix,
    # which shifts greens and reds before any grading starts.
    return f"scale={w}:{h}:flags=area:in_color_matrix=bt709,format=rgb24"


def sample_pixels(path, n=8, anchor=None, w=160, h=90):
    """Return a flat bytes object of RGB24 pixels sampled from n frames (1 for an image)."""
    info = probe(path)
    dur = info["duration"]
    times = [None] if dur <= 0 else [dur * (i + 0.5) / n for i in range(n)]
    buf = bytearray()
    for t in times:
        cmd = ["ffmpeg", "-v", "error"]
        if t is not None:
            cmd += ["-ss", f"{t:.3f}"]
        cmd += ["-i", path, "-frames:v", "1", "-vf", crop_expr(anchor) + rgb_scale(w, h),
                "-f", "rawvideo", "-"]
        p = subprocess.run(cmd, capture_output=True)
        if p.returncode == 0:
            buf += p.stdout
    if not buf:
        sys.exit(f"could not read frames from {path}")
    return bytes(buf)


def channel_stats(px):
    n = len(px) // 3
    out = {}
    for ci, name in enumerate("rgb"):
        ch = px[ci::3]
        m = sum(ch) / n
        v = sum((c - m) ** 2 for c in ch) / n
        out[name] = {"mean": m / 255, "std": math.sqrt(v) / 255}
    hist = [0] * 256
    for i in range(0, len(px) - 2, 3):
        y = int(KR * px[i] + KG * px[i + 1] + KB * px[i + 2])
        hist[min(y, 255)] += 1

    def pct(p):
        acc, target = 0, p * n
        for i, c in enumerate(hist):
            acc += c
            if acc >= target:
                return i / 255
        return 1.0

    out["luma"] = {"p01": pct(0.01), "p50": pct(0.5), "p99": pct(0.99),
                   "crushed_pct": 100 * sum(hist[:4]) / n, "clipped_pct": 100 * sum(hist[252:]) / n}
    # Cast is measured on near-neutral mid-tone pixels only: channel means of a colourful frame
    # move whenever saturation changes, which is not a cast.
    sr = sg = sb = cnt = 0
    for i in range(0, len(px) - 2, 3):
        r, g, b = px[i], px[i + 1], px[i + 2]
        if 40 < g < 230 and max(r, g, b) - min(r, g, b) < 40:
            sr += r; sg += g; sb += b; cnt += 1
    if cnt > n * 0.02:
        rm, gm, bm = sr / cnt / 255, sg / cnt / 255, sb / cnt / 255
        out["cast"] = {"r_minus_b": rm - bm, "g_minus_rb": gm - (rm + bm) / 2,
                       "neutral_pct": 100 * cnt / n}
    else:
        out["cast"] = {"r_minus_b": 0.0, "g_minus_rb": 0.0, "neutral_pct": 100 * cnt / n}
    return out


def flicker(path):
    """Frame-to-frame mean-luma jumps across the whole clip (exposure pumping)."""
    if is_image(path):
        return None
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf",
                        "scale=32:32:flags=area:in_color_matrix=bt709,format=gray",
                        "-f", "rawvideo", "-"], capture_output=True)
    data = p.stdout
    means = [sum(data[i:i + 1024]) / 1024 / 255 for i in range(0, len(data) - 1023, 1024)]
    if len(means) < 3:
        return None
    jumps = [abs(b - a) for a, b in zip(means, means[1:])]
    return {"frames": len(means), "max_jump_pct": 100 * max(jumps),
            "mean_jump_pct": 100 * sum(jumps) / len(jumps),
            "range_pct": 100 * (max(means) - min(means))}


# ---------------------------------------------------------------- colour math

def clamp(x, lo=0.0, hi=1.0):
    return lo if x < lo else hi if x > hi else x


def look_fn(params):
    """Build f(r,g,b)->(r,g,b) from a look dictionary. All keys optional."""
    p = dict(params)
    exposure = p.get("exposure", 0.0)
    temp, tint = p.get("temperature", 0.0), p.get("tint", 0.0)
    cdl = p.get("cdl", {})
    slope = cdl.get("slope", [1, 1, 1]); offset = cdl.get("offset", [0, 0, 0])
    power = cdl.get("power", [1, 1, 1]); cdl_sat = cdl.get("sat", 1.0)
    contrast, pivot = p.get("contrast", 1.0), p.get("pivot", 0.435)
    ss = p.get("split_shadows", [0, 0, 0]); sh = p.get("split_highlights", [0, 0, 0])
    sat, sdesat = p.get("saturation", 1.0), p.get("shadow_desat", 0.0)
    shoulder, floor = p.get("shoulder", 0.0), p.get("black_floor", 0.0)
    mix = p.get("mix", 1.0)
    gain = [2 ** exposure * (1 + 0.1 * temp), 2 ** exposure * (1 - 0.08 * tint),
            2 ** exposure * (1 - 0.1 * temp)]
    knee = 1 - 0.4 * shoulder

    def f(r, g, b):
        src = (r, g, b)
        # 1 exposure and white balance in linear light
        c = [((v ** 2.4) * gain[i]) ** (1 / 2.4) for i, v in enumerate(src)]
        # 2 ASC CDL (slope, offset, power) + CDL saturation
        c = [max(c[i] * slope[i] + offset[i], 0.0) ** power[i] for i in range(3)]
        if cdl_sat != 1.0:
            y = KR * c[0] + KG * c[1] + KB * c[2]
            c = [y + (v - y) * cdl_sat for v in c]
        # 3 contrast around a mid-grey pivot
        c = [pivot + (v - pivot) * contrast for v in c]
        # 4 split tone, weighted by luma
        y = clamp(KR * c[0] + KG * c[1] + KB * c[2])
        ws, wh = (1 - y) ** 2, y ** 2
        c = [c[i] + ss[i] * ws + sh[i] * wh for i in range(3)]
        # 5 saturation, with extra desaturation in deep shadows (film-like)
        y = KR * c[0] + KG * c[1] + KB * c[2]
        s = sat * (1 - sdesat * (1 - clamp(y / 0.35)))
        c = [y + (v - y) * s for v in c]
        # 6 highlight shoulder: compress above the knee instead of clipping
        if shoulder > 0:
            c = [v if v <= knee else knee + (1 - knee) * math.tanh((v - knee) / (1 - knee))
                 for v in c]
        # 7 black floor (milky lifted blacks)
        if floor:
            c = [floor + v * (1 - floor) for v in c]
        if mix != 1.0:
            c = [src[i] + (c[i] - src[i]) * mix for i in range(3)]
        return tuple(clamp(v) for v in c)
    return f


def match_fn(ref, clip, strength):
    """Per-channel mean/std transfer from clip stats to reference stats, clamped and blended."""
    maps = []
    for ch in "rgb":
        mr, sr = ref[ch]["mean"], ref[ch]["std"]
        mc, sc = clip[ch]["mean"], clip[ch]["std"]
        ratio = clamp(sr / sc if sc > 1e-4 else 1.0, 0.75, 1.33)
        maps.append((mc, mr, ratio))

    def f(r, g, b):
        out = []
        for v, (mc, mr, ratio) in zip((r, g, b), maps):
            mapped = (v - mc) * ratio + mr
            out.append(clamp(v + strength * (mapped - v)))
        return tuple(out)
    return f, maps


def write_cube(fn, path, title):
    with open(path, "w", newline="\n") as fh:
        fh.write(f'TITLE "{title}"\nLUT_3D_SIZE {LUT_SIZE}\nDOMAIN_MIN 0 0 0\nDOMAIN_MAX 1 1 1\n')
        n = LUT_SIZE - 1
        for bi in range(LUT_SIZE):          # red changes fastest, blue slowest (Adobe spec)
            for gi in range(LUT_SIZE):
                for ri in range(LUT_SIZE):
                    r, g, b = fn(ri / n, gi / n, bi / n)
                    fh.write(f"{r:.6f} {g:.6f} {b:.6f}\n")


# ---------------------------------------------------------------- render

def ff_path(p):
    """Escape a path for use inside an ffmpeg filter argument."""
    return os.path.abspath(p).replace("\\", "/").replace(":", "\\:").replace("'", "\\'")


def render(clip, out, luts=(), deflick=False, deband=False, grain=0, scale=None, h264=False):
    info = probe(clip)
    vf = []
    if deflick:
        vf.append("deflicker=mode=pm:size=5")
    w, h = (scale.split("x") if scale else (info["width"], info["height"]))
    vf.append(f"scale={w}:{h}:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt709,"
              "format=gbrp16le")
    if deband:
        vf.append("deband=1thr=0.012:2thr=0.012:3thr=0.012:range=16:blur=1")
    for lut in luts:
        vf.append(f"lut3d=file='{ff_path(lut)}':interp=tetrahedral")
    vf.append("scale=in_color_matrix=bt709:out_color_matrix=bt709:out_range=tv,"
              + ("format=yuv420p" if h264 else "format=yuv422p10le"))
    if grain:
        vf.append(f"noise=c0s={int(grain)}:c0f=t")
    vf.append("setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv")
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", clip, "-map", "0:v:0", "-map", "0:a?",
           "-map_metadata", "0", "-vf", ",".join(vf),
           "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
           "-color_range", "tv"]
    if h264:
        cmd += ["-c:v", "libx264", "-preset", "slow", "-crf", "14", "-profile:v", "high",
                "-tune", "film", "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart"]
    else:
        cmd += ["-c:v", "prores_ks", "-profile:v", "3", "-vendor", "apl0",
                "-c:a", "pcm_s24le", "-movflags", "+write_colr"]
    run(cmd + [out])
    return out


def font_opt():
    if platform.system() == "Windows":
        for f in ("arialbd.ttf", "arial.ttf", "segoeui.ttf"):
            p = os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts", f)
            if os.path.exists(p):
                return "fontfile='" + p.replace("\\", "/").replace(":", "\\:") + "':"
    return ""


def sheet(paths, out, cols=4):
    tmp = tempfile.mkdtemp(prefix="grade_sheet_")
    font = font_opt()
    try:
        for i, p in enumerate(paths, 1):
            d = probe(p)["duration"]
            cmd = ["ffmpeg", "-v", "error", "-y"]
            if d > 0:
                cmd += ["-ss", f"{d / 2:.3f}"]
            label = os.path.splitext(os.path.basename(p))[0][:40].replace(":", "-").replace("'", "")
            cmd += ["-i", p, "-frames:v", "1", "-vf",
                    "scale=480:270:force_original_aspect_ratio=decrease:in_color_matrix=bt709,"
                    "pad=480:270:(ow-iw)/2:(oh-ih)/2,"
                    f"drawtext={font}text='{i} {label}':x=6:y=6:fontsize=16:fontcolor=yellow:"
                    "box=1:boxcolor=black@0.6", os.path.join(tmp, f"{i:03d}.png")]
            run(cmd)
        cols = max(1, min(cols, len(paths)))
        rows = math.ceil(len(paths) / cols)
        run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(tmp, "%03d.png"), "-vf",
             f"tile={cols}x{rows}:padding=4:margin=4", "-frames:v", "1", "-q:v", "2", out])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    return out


# ---------------------------------------------------------------- commands

def parse_anchor(s):
    if not s:
        return None
    v = [float(x) for x in s.split(",")]
    if len(v) != 4 or not all(0 <= x <= 1 for x in v):
        sys.exit("anchor must be x,y,w,h in 0-1")
    return v


def describe(path, st, fl):
    L, c = st["luma"], st["cast"]
    flags = []
    if L["p01"] > 0.10:
        flags.append("milky blacks (p01 > 0.10)")
    if L["crushed_pct"] > 8:
        flags.append(f"crushed shadows ({L['crushed_pct']:.1f}% near 0)")
    if L["clipped_pct"] > 2:
        flags.append(f"clipped highlights ({L['clipped_pct']:.1f}% near 1)")
    if abs(c["r_minus_b"]) > 0.08:
        flags.append("strong warm cast" if c["r_minus_b"] > 0 else "strong cool cast")
    if abs(c["g_minus_rb"]) > 0.04:
        flags.append("green cast" if c["g_minus_rb"] > 0 else "magenta cast")
    if fl and fl["max_jump_pct"] > 2.0:
        flags.append(f"exposure pumping (max jump {fl['max_jump_pct']:.1f}%) -> try --deflicker")
    if c["neutral_pct"] < 2:
        cast = "  cast n/a (no neutral pixels)"
    else:
        cast = f"  R-B {c['r_minus_b']:+.3f}  G-RB {c['g_minus_rb']:+.3f}"
    line = (f"{os.path.basename(path)}: black {L['p01']:.3f}  mid {L['p50']:.3f}  white {L['p99']:.3f}"
            + cast)
    if fl:
        line += f"  flicker max {fl['max_jump_pct']:.1f}%"
    return line + ("\n    ! " + "; ".join(flags) if flags else "")


def cmd_stats(a):
    anchor = parse_anchor(a.anchor)
    report = {}
    for p in a.inputs:
        st = channel_stats(sample_pixels(p, anchor=anchor))
        fl = flicker(p)
        report[p] = {"stats": st, "flicker": fl}
        print(describe(p, st, fl))
    if a.json:
        with open(a.json, "w") as fh:
            json.dump(report, fh, indent=2)


def load_look(a):
    if a.preset:
        if a.preset not in PRESETS:
            sys.exit("unknown preset; run: grade.py presets")
        params = dict(PRESETS[a.preset])
    elif a.params:
        with open(a.params) as fh:
            params = json.load(fh)
    else:
        sys.exit("give --preset or --params")
    params.pop("_about", None)
    if a.mix is not None:
        params["mix"] = a.mix
    return params


def cmd_look(a):
    params = load_look(a)
    write_cube(look_fn(params), a.out, a.preset or os.path.basename(a.params))
    print(f"wrote {a.out}  ({json.dumps(params)})")


def cmd_match(a):
    ref = channel_stats(sample_pixels(a.reference, anchor=parse_anchor(a.ref_anchor)))
    clip = channel_stats(sample_pixels(a.clip, anchor=parse_anchor(a.anchor)))
    fn, maps = match_fn(ref, clip, a.strength)
    write_cube(fn, a.out, "match " + os.path.basename(a.clip))
    for ch, (mc, mr, ratio) in zip("RGB", maps):
        print(f"{ch}: mean {mc:.3f} -> {mr:.3f}  contrast x{ratio:.2f}")
    print(f"wrote {a.out}")


def cmd_apply(a):
    render(a.clip, a.out, a.lut or [], a.deflicker, a.deband, a.grain, a.scale, a.h264)
    print(f"wrote {a.out}")


def cmd_batch(a):
    os.makedirs(a.out, exist_ok=True)
    lut_dir = os.path.join(a.out, "luts"); os.makedirs(lut_dir, exist_ok=True)
    clips = sorted(os.path.join(a.clip_dir, f) for f in os.listdir(a.clip_dir)
                   if f.lower().endswith(VIDEO_EXT))
    if not clips:
        sys.exit("no clips found")
    ref = channel_stats(sample_pixels(a.ref, anchor=parse_anchor(a.ref_anchor)))
    anchor = parse_anchor(a.anchor)
    ext = ".mp4" if a.h264 else ".mov"
    lines = ["# Grade batch report", "", f"Reference: `{a.ref}`  strength {a.strength}  "
             f"look `{a.look or 'none'}`  deflicker {a.deflicker}  deband {a.deband}  grain {a.grain}",
             "", "## Before", ""]
    outs = []
    for c in clips:
        name = os.path.splitext(os.path.basename(c))[0]
        st = channel_stats(sample_pixels(c, anchor=anchor))
        lines.append("    " + describe(c, st, flicker(c)).replace("\n", "\n    "))
        fn, _ = match_fn(ref, st, a.strength)
        mcube = os.path.join(lut_dir, f"{name}_match.cube")
        write_cube(fn, mcube, "match " + name)
        luts = [mcube] + ([a.look] if a.look else [])
        out = os.path.join(a.out, f"{name}_graded{ext}")
        render(c, out, luts, a.deflicker, a.deband, a.grain, a.scale, a.h264)
        outs.append(out)
        print(f"graded {name}")
    lines += ["", "## After", ""]
    for o in outs:
        st = channel_stats(sample_pixels(o, anchor=anchor))
        lines.append("    " + describe(o, st, flicker(o)).replace("\n", "\n    "))
    sheet(clips, os.path.join(a.out, "sheet_before.jpg"))
    sheet(outs, os.path.join(a.out, "sheet_after.jpg"))
    lines += ["", "Review `sheet_before.jpg` against `sheet_after.jpg`: the after sheet should read",
              "as one film. Anything that still jumps gets a manual trim in the editor or a",
              "per-shot params file."]
    with open(os.path.join(a.out, "report.md"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")
    print(f"wrote {a.out}/report.md, sheet_before.jpg, sheet_after.jpg")


def cmd_sheet(a):
    print("wrote", sheet(a.inputs, a.out, a.cols))


def cmd_presets(_):
    for k, v in PRESETS.items():
        print(f"{k:14s} {v['_about']}")


def main():
    need("ffmpeg"); need("ffprobe")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)

    s = sub.add_parser("presets"); s.set_defaults(fn=cmd_presets)

    s = sub.add_parser("stats"); s.add_argument("inputs", nargs="+")
    s.add_argument("--anchor"); s.add_argument("--json"); s.set_defaults(fn=cmd_stats)

    s = sub.add_parser("look"); g = s.add_mutually_exclusive_group(required=True)
    g.add_argument("--preset"); g.add_argument("--params")
    s.add_argument("--mix", type=float); s.add_argument("--out", required=True)
    s.set_defaults(fn=cmd_look)

    s = sub.add_parser("match"); s.add_argument("reference"); s.add_argument("clip")
    s.add_argument("--out", required=True); s.add_argument("--strength", type=float, default=0.8)
    s.add_argument("--ref-anchor"); s.add_argument("--anchor"); s.set_defaults(fn=cmd_match)

    def render_opts(s):
        s.add_argument("--deflicker", action="store_true")
        s.add_argument("--deband", action="store_true")
        s.add_argument("--grain", type=int, default=0)
        s.add_argument("--scale"); s.add_argument("--h264", action="store_true")

    s = sub.add_parser("apply"); s.add_argument("clip"); s.add_argument("--out", required=True)
    s.add_argument("--lut", action="append"); render_opts(s); s.set_defaults(fn=cmd_apply)

    s = sub.add_parser("batch"); s.add_argument("clip_dir"); s.add_argument("--ref", required=True)
    s.add_argument("--out", required=True); s.add_argument("--look")
    s.add_argument("--strength", type=float, default=0.8)
    s.add_argument("--ref-anchor"); s.add_argument("--anchor"); render_opts(s)
    s.set_defaults(fn=cmd_batch)

    s = sub.add_parser("sheet"); s.add_argument("inputs", nargs="+")
    s.add_argument("--out", required=True); s.add_argument("--cols", type=int, default=4)
    s.set_defaults(fn=cmd_sheet)

    a = ap.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
