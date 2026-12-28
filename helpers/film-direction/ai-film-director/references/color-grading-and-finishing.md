# Color Grading and Finishing

Load this file when the cut is assembled and the picture needs to become one film: shot matching, the look, deflicker, deband, grain, the master render, delivery specs, or a DaVinci Resolve handoff. Load it also when the director's book sets the grade plan, because the look decided in Phase 3 is the one executed here.

Lighting design and the color script — what the light *should* be — live in [lighting-and-color.md](lighting-and-color.md). This file is what happens to the pixels after generation. The tool is [`scripts/grade.py`](../scripts/grade.py); DaVinci Resolve is the alternative for a human colorist, and the two share the same `.cube` LUTs.

## Why AI films need the grade more than camera films

A camera film shot on one sensor, one lens set and one lighting package arrives with a common baseline. An AI film arrives as 40–80 independent generations. Each has its own exposure, white balance, contrast curve and saturation decision, made by a model that has never seen the neighbouring shot. Expect:

- **Per-clip drift.** Every clip has a slightly different black level, warmth and saturation. Side by side on the timeline, the cut "breathes" at every splice. This is the single most common reason an AI film reads as a playlist rather than a film (Q4 in [qc-checklist.md](../assets/qc-checklist.md)).
- **In-clip exposure pumping.** The whole frame brightens and darkens by 1–5% over a few frames, unrelated to any source in the scene.
- **Default "AI sheen."** Over-saturated, over-sharpened, highlights clipped hard, a glossy specular on every surface. Juries recognise it in a second.
- **8-bit, heavily compressed sources.** Dark gradients (night sky, smoke, a black backdrop) band into steps as soon as you push them.
- **Still-to-video mismatch.** A Seedream or Nano Banana keyframe and the Seedance clip made from it do not share the same curve; the clip is usually flatter and slightly cooler.

None of these is a prompt problem worth re-spending a generation on when the clip is otherwise right. The [cost ladder](failure-modes.md) puts "fix in the edit" below regeneration for exactly this reason. In [editing-and-assembly.md](editing-and-assembly.md): a colour or exposure mismatch with the neighbour is always graded, never re-rolled.

## The finishing pipeline

The order is fixed. Each step assumes the one before it is finished, and doing them out of order means re-doing them.

| # | Step | What it does | Tool | Gate |
|---|---|---|---|---|
| 1 | Lock picture | No more trims or shot swaps. Grading an unlocked cut wastes the match work | Editor | Edit timeline signed off |
| 2 | Upscale selects | Bring final selects to delivery resolution *before* grading. Grading 720p and upscaling after re-sharpens the grain and halos the edges | The generator's own upscaler (logged as generation), or editor scale | Every clip at 1920×1080 or above |
| 3 | Archive originals | Copy every downloaded clip, untouched, to an `originals/` folder. Never overwrite. Grading always writes new files | File system | Originals folder complete, hashes logged |
| 4 | Measure | Black point, mid, white point, cast and flicker per clip | `grade.py stats` | Outliers listed |
| 5 | Repair | Deflicker the pumping clips, deband the dark gradients | `grade.py apply --deflicker --deband` | Flicker ≤ 2% frame to frame |
| 6 | Balance and match | Bring every clip to the scene's reference shot — same black, same mid, same neutral | `grade.py match` / `batch` | Before/after sheets read as one scene |
| 7 | Scene look | The color-script look for this act or scene, one LUT per scene | `grade.py look`, per-scene params | Matches the director's book grade plan |
| 8 | Film look | Anything that is true of every frame in the film: grain, highlight shoulder, print feel | Last LUT + `--grain` | One pass on the whole timeline |
| 9 | Titles and subtitles | Burned in or as a sidecar, per the delivery rules. Titles go on *after* the grade so their white stays white | Editor | Subtitle spell-check, safe area |
| 10 | Master and deliver | ProRes master, then the delivery encode, tags checked | `grade.py apply`, ffprobe | Delivery checklist below |
| 11 | QC on target screens | Watch the delivery file on a laptop, a phone and a TV | Eyes | Gate 3 Q4 ≥ 13/15 |

Step 6 and step 7 are different jobs. Matching removes differences the audience should not notice. The look adds a difference the audience should feel. Mixing them in one adjustment is how a grade turns into a fight between shots.

## The reference shot and the anchor tone

Pick one **reference shot per scene**: the clip that is closest to the director's book, well exposed, with a neutral or known-colour surface in it. Every other clip in the scene is matched *to it*, not to an average.

Then pick one **anchor tone** for the film: a surface that must read the same in every shot it appears in.

- People: skin. On the vectorscope, skin of any complexion sits on the skin-tone line (roughly 11 o'clock). Hue drift off that line is the first thing an audience reads as "wrong", long before brightness.
- Puppets, animation, stylised characters: the character's main material — pine wood, felt, clay, kraft paper. Lock it like skin.
- Products: the product's brand colour, measured on its flattest face.

Match on the anchor, not on the whole frame. `grade.py match` takes `--ref-anchor` and `--anchor` as normalised regions `x,y,w,h` (0–1), so the hero's torso in shot 12 can be matched to the hero's torso in the reference shot even though they sit in different places in the frame. Whole-frame matching drags a night exterior toward the average of a lit interior, which is wrong; anchor matching only corrects the material that should not change.

## Reading the measurements

`grade.py stats` prints, per clip, values in 0–1 display range:

| Field | Healthy for a normal scene | Flag |
|---|---|---|
| `black` (1st percentile luma) | 0.02–0.08 | > 0.10 milky, unless the look asks for it; > 8% of pixels near 0 is crushed shadow detail |
| `mid` (median luma) | 0.35–0.55 day, 0.15–0.35 night | Night scenes below ~0.12 turn to blocks after online compression |
| `white` (99th percentile) | 0.85–0.95 | > 2% of pixels near 1 means hard-clipped highlights, the "video" look |
| `R-B` on near-neutral pixels | Matches the reference shot within ±0.02 | > ±0.08 is a visible cast |
| `G-RB` on near-neutral pixels | ±0.02 | Positive is green (fluorescent, a common AI drift), negative is magenta |
| `flicker max` | < 1% | > 2% is visible pumping; deflicker it |

These are guides for spotting the outlier on a timeline, not targets every shot must hit. A firelit scene is supposed to have a warm cast; what matters is that every shot in that scene has the *same* cast.

## Looks

A look is a LUT made from a short list of decisions. `grade.py look` builds a 33-point `.cube` from either a preset or a params JSON. The same file loads into DaVinci Resolve, Premiere, Final Cut, CapCut or ffmpeg.

Presets (all restrained by design; push with a params file, not by stacking):

| Preset | Use | Avoid when |
|---|---|---|
| `neutral` | Finishing only: rolled highlights, slightly less saturation than the AI default. The safe floor for any film | Never wrong; sometimes not enough |
| `film-warm` | Drama default: warm highlights, cool shadows, soft shoulder, faint black lift | The story's colour script is cold |
| `memory-gold` | Flashback, nostalgia, childhood | Used for more than one sequence: it stops meaning "past" |
| `firelight` | Flame, candle, hearth as the only source | Daylight scenes |
| `night-blue` | Night-for-night exteriors | Interiors lit by tungsten practicals |
| `teal-orange` | Action, commercial, genre | Anything quiet. Even restrained, it reads "trailer" |
| `bleach-bypass` | War, industry, grief, procedure | Skin-led emotional close-ups |
| `noir-mono` | Black and white | The story uses colour as a clue |

Params file keys (all optional): `exposure` (stops), `temperature` and `tint` (−1…1), `cdl` (`slope`, `offset`, `power` per channel and `sat`, the ASC CDL standard a colorist can retype in any grading app), `contrast`, `pivot`, `split_shadows` and `split_highlights` (RGB offsets, ±0.03 is already strong), `saturation`, `shadow_desat`, `shoulder` (0–1 highlight roll-off), `black_floor` (0–0.06 milky lift), `mix` (0–1 strength).

Rules for looks:

- **One look per scene, one film look on top.** Never a different look per shot.
- **Run the LUT at 60–85%, not 100%.** `--mix 0.75` keeps the look and gives back the shadow detail. In Resolve, use the node's Key Output gain for the same effect.
- **Change the look only where the colour script changes the beat.** If the look changes and the audience cannot say why, it reads as a mistake.
- **Restraint reads as confidence.** A heavy teal-orange crush, a vignette you can see, or a LUT at full strength is the signature of an amateur grade. The festival-winning AI films ([listen-to-meh-analysis.md](listen-to-meh-analysis.md), [lily-analysis.md](lily-analysis.md)) grade lightly and consistently.

## Repairs specific to AI footage

| Symptom | Cause | Repair | Cost |
|---|---|---|---|
| The whole frame pulses brighter and darker | Model exposure pumping (F12) | `--deflicker` (ffmpeg `deflicker`, 5-frame window). Resolve: Deflicker effect (Studio edition). If the pumping is > 5%, trim to the steady section instead | Free |
| Steps in a dark gradient, sky or smoke | 8-bit source pushed by the grade | `--deband` before the LUTs, then `--grain 4–8` after them. Grain hides the remaining steps and survives compression better than a smooth gradient | Free |
| Plastic, glossy "AI sheen" on every surface | Generator default: high saturation, hard highlight clip | `shoulder` 0.3–0.5, `saturation` 0.85–0.95, fine grain. Do not soften: blur reads as a lower-quality clip | Free |
| One shot warmer or greener than its neighbours | Per-clip white balance drift (F12, F16) | `grade.py match` to the scene's reference shot, on the anchor | Free |
| A keyframe still and its video do not match | Different model, different curve | Match the clip to the still, never the still to the clip; the still is what the director approved | Free |
| Skin, wood or product colour shifts inside a clip | Identity drift showing up as colour (F1) | A grade cannot fix an identity drift. Trim, cut away, or regenerate | Regeneration |
| Edges halo after upscaling | Sharpening by the upscaler, then by the grade | Upscale first, never sharpen after, add grain last | Free |
| Night scene turns into blocks online | Mid too low for the streaming encoder | Lift the mid to ≥ 0.15, keep detail above 0.04, deliver at a higher bitrate | Free |

## Order of operations inside one clip

Fixed, and the same in `grade.py apply` and in a Resolve node tree:

1. Decode with the Rec.709 matrix forced. Untagged AI clips are otherwise decoded with the BT.601 matrix by many tools, which shifts greens and reds before any grade starts.
2. Deflicker.
3. Scale to delivery resolution (Lanczos).
4. Convert to 16-bit RGB.
5. Deband.
6. Shot-match LUT.
7. Scene look LUT.
8. Film look (if separate).
9. Convert to 10-bit YUV.
10. Grain, on luma only. Chroma grain reads as video noise, not film.
11. Encode with explicit `bt709` tags for primaries, transfer and matrix.

## DaVinci Resolve handoff

Use Resolve when a human colorist takes over, when you need secondaries (a qualifier on the sky, a window on a face), or when the director wants to grade by eye on a calibrated monitor.

Project setup for AI footage (all of it display-referred Rec.709):

- Color science: DaVinci YRGB. Timeline colour space: Rec.709 Gamma 2.4. Output colour space: Rec.709 Gamma 2.4.
  - Alternative when you will push the grade hard: DaVinci YRGB Color Managed, input Rec.709 Gamma 2.4, timeline DaVinci Wide Gamut / Intermediate, output Rec.709 Gamma 2.4. The wide working space gives smoother highlight roll-off under heavy looks.
- Copy the `.cube` files from `grade.py` into Resolve's LUT folder (Project Settings → Color Management → Open LUT Folder), then Update Lists.

Node tree per clip, serial unless noted:

| Node | Job | Notes |
|---|---|---|
| 01 Repair | Deflicker, noise reduction | Studio edition. Skip on clean clips |
| 02 Balance | Offset and gain to the reference shot | Or apply the clip's `_match.cube` here |
| 03 Contrast | Curve, pivot | Small. The look carries most of the contrast |
| 04 Secondaries (parallel) | Skin or anchor qualifier, sky, a window on the face | Only where a shot needs it |
| 05 Scene look | Scene `.cube`, Key Output 0.6–0.85 | Better as a Group post-clip node, so one change moves the whole scene |
| 06 Film look | Shoulder, grain | Timeline node, so it is applied once to everything |

Resolve's neural-engine features — Magic Mask, Relight, Super Scale, Face Refinement, AI noise and deflicker tools — are AI processing. Log them like a generation and disclose them. In a competition with a tool-share rule, they may count against the share that must come from the mandated model. Ask before relying on them.

On macOS, QuickTime and Safari show a correctly tagged Rec.709 file lighter than Resolve's viewer. Judge the grade on the screen class the audience or jury will actually use, not on the grading viewer alone.

## The grade plan (written in Phase 3)

The director's book carries a grade plan alongside the colour script. One row per scene:

| Scene | Beat | Reference shot | Anchor | Look (preset or params) | Mix | Notes |
|---|---|---|---|---|---|---|
| SC01 | Setup | SH03 | Hero wood, torso | `firelight` | 0.7 | Warm baseline the film returns to |
| SC04 | Crisis | SH31 | Hero wood, torso | `params/sc04_cold.json` | 0.8 | Warm removed; shadow_desat 0.6 |
| Film | — | — | — | `neutral` shoulder + grain 6 | 1.0 | Applied once on the timeline |

Writing this in Phase 3 changes the prompts: if SC04 will be graded cold, the generation should already be cold, because a grade can move a colour 10–20% before the image breaks, never from firelight to moonlight.

## Commands

```bash
# 1 measure every clip in a scene, find the outliers
python scripts/grade.py stats production/clips/sc01/*.mp4

# 2 build the scene look (preset or params) at 75%
python scripts/grade.py look --preset firelight --mix 0.75 --out grade/sc01_look.cube

# 3 match every clip to the reference on the anchor, apply the look, repair, add grain
python scripts/grade.py batch production/clips/sc01 --ref production/clips/sc01/SH03.mp4 \
    --ref-anchor 0.40,0.35,0.20,0.30 --anchor 0.40,0.35,0.20,0.30 \
    --look grade/sc01_look.cube --deflicker --deband --grain 6 --out grade/sc01

# 4 compare: grade/sc01/sheet_before.jpg vs sheet_after.jpg, and read report.md

# a single clip with hand-picked LUTs, delivered as H.264
python scripts/grade.py apply clip.mp4 --lut match.cube --lut look.cube --grain 6 --h264 --out clip_graded.mp4
```

`batch` writes one `_match.cube` per clip into `luts/`, a ProRes 422 HQ (10-bit) file per clip, before/after contact sheets and a `report.md` with the measurements before and after. The ProRes files go back into the editor in place of the originals; the edit decisions do not change.

## Delivery

| Item | Master | Delivery (online, festival upload) |
|---|---|---|
| Codec | ProRes 422 HQ, 10-bit 4:2:2 | H.264 High, 8-bit 4:2:0 (or what the rules name) |
| Resolution | Delivery resolution or above | 1920×1080 minimum unless the rules say otherwise |
| Frame rate | The timeline's, never converted at export | Same |
| Colour tags | bt709 / bt709 / bt709, limited range | Same; check with `ffprobe -show_entries stream=color_space,color_transfer,color_primaries` |
| Bitrate | — | 20–40 Mb/s for 1080p; dark films toward the top |
| Audio | 24-bit PCM | AAC 320 kb/s; loudness from the director's book Delivery block |
| Metadata | Carried from the source | Carried; never stripped. The watermark and content credentials stay |

Watermarks: grading never crops, reframes or vignettes over a generator's watermark. A punch-in or reframe in the edit can remove it, which competition rules usually forbid. Check the four corners of the delivery file before upload.

## Disclosure and logging

- Log the grade as post-production in the production log: tool, version, which clips, which LUTs, output file names. Grading modifies generated pixels; it does not create content.
- Keep the `.cube` files and `report.md` with the project. They are the evidence that the grade is a global, documented treatment and not a hidden repaint.
- Any AI-assisted step inside the grading app is a generation for disclosure purposes (see the Resolve note above).

## Checklist before the grade is signed off

- [ ] Picture locked; originals archived untouched.
- [ ] Every clip upscaled to delivery resolution before grading.
- [ ] Every scene has a reference shot and the anchor is named.
- [ ] `stats` shows no clip outside its scene by more than ±0.02 cast or ±0.05 mid without a story reason.
- [ ] No clip pumps more than 2% frame to frame.
- [ ] No banding in dark gradients on a laptop at full screen.
- [ ] One look per scene, LUTs at 60–85%, one film-level pass.
- [ ] Titles and subtitles added after the grade.
- [ ] Delivery file tagged bt709 and within the bitrate table; watermark intact.
- [ ] Watched once on a laptop, once on a phone, once on a TV. Nothing jumped at a cut.
