# Director's plan: plan every video shot by shot, pick the maker per shot

Read this after Step 0 (the kind of video) and before making anything. Sources: the notes in the shared folder,
dated 27 Dec 2026: `director-planning-research`, `fast-3d-rendering-research`, `adobe-to-artcraft-research`,
`blender-speed-test`. Methods borrowed from studio practice (brief → treatment → two-column script → storyboard →
animatic → shot list), from SallyRS/video-director (MIT, installed as the `video-director` skill), from the
OpenMontage scene-plan schema (AGPL: ideas only, no code) and from the papers VideoDirectorGPT, Anim-Director,
FilmAgent, MovieAgent, CineCrew and UniVA-Skill (plan film → scene → shot as structured data; stills before
motion; one registered tool per shot; build only against the approved plan; a separate critic).

**Keep it light.** A 2026 test (b1rdmania/motion-design) found a heavy directing ritual did not beat plain
prompting; what helped was asking about the audience, checking at viewing size, a fresh reviewer and continuity.
So: a brief, a two-column script, a shot plan and a contact sheet. A full treatment only for big client films.

## 1. Intake: understand the situation first (5 questions at most)

Ask only what the conversation has not already answered:
1. **Goal and audience:** who watches, what they should do after.
2. **Where it plays and how long:** LinkedIn feed, event screen, sales call, website; ratio; length.
3. **Time available:** tonight, 2 days, no limit. This decides which makers are realistic.
4. **Quality target:** draft, client-ready, showreel.
5. **Must-show material:** the real app (logins?), logo, people, product photos, a reference video they like.

Then run `sh "$ENG/pc-check.sh"` and read the machine: CPU, GPU, free RAM, free disk, which makers are installed.
On this laptop (27 Dec 2026): i5-8365U, Intel UHD 620, 14 GB RAM with often only 1 to 2 GB free, no CUDA.

## 2. One-page brief → OK

Goal, audience, single message (one sentence), CTA, length and ratios, language (EN/AR), voice, music mood,
**style lock** (palette, fonts, motion language, texture) and **continuity lock** (logo, UI version, character,
screen direction, light direction), time budget, quality target.

## 3. Two-column script with timings → OK (script lock)

| Time | Picture (what is on screen) | Sound (VO words, SFX, music) |
|---|---|---|

Beat spine: hook → problem → turn → proof → payoff → CTA (adapt per kind). ~2.5 English words a second is a
planning figure. Text on screen stays up at least as long as it takes to read twice.

## 4. Shot plan → OK

Save `plan.v1.json` in the project. Every maker call names a shot id from the approved version; a change makes
`plan.v2.json` and needs a new OK. Shots cover the film with no gaps.

Per shot:

| Field | What |
|---|---|
| `id` | `S03` |
| `beat`, `purpose` | What the viewer knows or feels after this shot that they did not before. No answer: cut it |
| `start_s`, `duration_s` | |
| `on_screen`, `text` | Layout, subject, exact words |
| `vo`, `sound` | Exact VO words; SFX and music cues |
| `camera` | Shot size, angle, move ("push-in 110%", "orbit 30°", "parallax 3 layers") |
| `transition_in/out` | Cut, match cut, whip, morph, carry-object. Name what carries across the cut |
| `intensity` | 1 to 5; the plan shows the curve |
| `hero` | true for at most 1 to 2 shots; they get the time budget |
| `approach` | real-app clip, kinetic type, UI motion, data/map, 2D illustration, character, light 3D, hero 3D, comp over footage, filmed/AI footage, Vox collage |
| `maker`, `why` | Exactly one tool (table §5) and why it beats the others for this shot |
| `assets` | Each with source: provided / record / make / license |
| `fallback` | The cheaper tool and what is lost |
| `est_time`, `est_quality` | Minutes on THIS machine incl. render (table §6); draft / good / great + the risk |
| `checks` | Readable at phone size, text time, VO sync, brand |
| `status` | planned / approved / built / final |

Show the owner a readable table: **# | time | beat | on screen | VO | camera | transition | approach | maker |
fallback | est. time**, plus the total estimated time. Offer swaps for any slow shot.

## 5. Which maker for which shot (first match wins, then check §6)

| The shot needs… | Maker | Fallback |
|---|---|---|
| The real product working (proof) | **record.mjs + this Remotion engine** | `make-video-mockup`; HyperFrames UI recreation |
| The real site on a device, filmic camera | **make-video-mockup** / `get-device-frames` | Remotion clip in a device frame |
| Kinetic type, titles, stats, charts, maps, lower thirds, logo sting, UI motion | **HyperFrames** (`engine/hf.sh`; skills `hyperframes`, `logo-animation`, `motion-background`) | Remotion scene |
| One consistent illustrated/motion explainer, ~60 to 75 s | **video-explainer** or **huashu-motion** | HyperFrames scene by scene |
| Launch ad with scoring | **cinetic-studio**, **huashu-motion**, `cinecode` ad mode | HyperFrames |
| Remake a reference film shot by shot | **remake-video** (`rebuild-video` for our own film) | HyperFrames from the reference plan |
| Code-only cinematic short, abstract, music-video moment | **cinecode** | HyperFrames + three.js |
| Light 3D: floating phone, logo extrude, isometric scene, particles | **HyperFrames + three.js** (+ `three.quarks` in `~/Projects/video-editing-tools/libs`) | Blender EEVEE PNG sequence |
| Hero 3D: glossy product, materials, 3D world, mascot, Zack D.-style what-if | **Blender 5.3.1** headless (`~/Projects/video-editing-tools/blender-5.3.1/blender -b --factory-startup --python-exit-code 1 -P shot.py`) | three.js in HyperFrames; a Blender still + 2.5D parallax in EffectCraft; a shorter shot |
| After Effects-class comp: footage + layers, track mattes, glows, tracking, roto, corner pin, motion blur, or an editable `.aep` / Lottie as a deliverable | **EffectCraft** (skill `effectcraft`; AE know-how in `references/adobe-knowhow/`) | HyperFrames with CSS/WebGL filters |
| Character or cel animation, bones, lip sync | **AniCraft** | HyperFrames SVG puppet |
| Vector art / icons to animate | **VectorCraft** → SVG into HyperFrames or EffectCraft | Inline SVG |
| Photo plates, cutouts, Vox collage pieces, textures | **PhotoCraft** (grade stills in LightCraft) | CSS masks |
| Talking-head or filmed footage edit: cut silences, fillers, captions, colour | **auto-editor** first pass, then **FilmCraft** (transcript, removeFillers, captions, Lumetri) | ffmpeg + `remotion-captions` |
| The final edit of mixed parts | **This engine** (each part a `scene.clip`) or **HyperFrames** root, or **FilmCraft** when a Premiere-style editable project is wanted | ffmpeg concat |
| Sound: music, stems, SFX, mix | `layered-sound`, huashu composer, **SoundCraft** (31 plug-ins, buses, stems); verify loudness with ffmpeg `loudnorm` | Remotion ducking |
| Photoreal people or places that cannot be built or recorded | AI footage via `ai-film-director` / `cinematic-director`, **only if an account is connected** | Redesign as motion graphics, and say so |

Supporting skills for the director's taste: `motion-art-direction`, `animation-principles`, `shot-composition`,
`color-motion`, `beat-sync-editing`, `video-director` (options rounds, storyboard, motion spec), `launch-video-direction`.

**Mixing rules:** one spec for all makers (size, fps, fonts, palette, easing, caption style); every part renders to
MP4 (or PNG/ProRes 4444 with alpha for overlays) with no music; one music bed and one voice go over the whole film
at the end; carry an object, colour or position across each cut between tools; no more than about 3 visual
approaches in a 60 s film unless the idea is "many worlds" (a suggestion, not a published rule).

## 6. Time on this machine, and how to talk about it

Measured 27 Dec 2026 (Blender 5.3.1, one 960x540 frame of a simple scene, incl. start-up): EEVEE 39.7 s, Cycles
CPU 32 samples + denoise 34.0 s. Other rows are estimates: time the first shot of each kind and update this table.

| Maker | One 5 s 1080p shot here | Say |
|---|---|---|
| HyperFrames / Remotion 2D | ~1 to 5 min | "Quick." |
| HyperFrames + three.js | ~3 to 15 min | "Fine." |
| Real-app clip | real time + ~2 to 5 min | "Quick, needs the app running." |
| EffectCraft / FilmCraft render | ~0.4x real time; heavy effects slower | "Okay." |
| Blender Workbench (isometric, flat) | ~1 to 4 min | "Fine." |
| Blender EEVEE at 50 to 67%, upscaled | ~10 to 60 min | "Slow but doable. I'll render 1 frame first." |
| Blender Cycles CPU | hours | "Very slow here: about X h. Options: shorter, lower res + upscale, EEVEE, a still with parallax, or overnight. Want me to try?" |

**Blender on this laptop:** one render at a time (RAM is the limit, parallel processes don't help); write PNG
sequences so a crash resumes; render at 50 to 67% and upscale with ffmpeg; EEVEE with ray tracing off and 16 to 32
samples; Cycles only for 1 to 2 s hero shots (32 to 64 samples, adaptive, OpenImageDenoise, 4 bounces); if the
Intel graphics misbehave, add `--gpu-backend opengl`. The "fast Rust Blender" people post about is **vork**
(voyager-so/vork, Nov 2026); it needs a ray-tracing GPU, so it does not help here (copy in
`~/Projects/video-editing-tools/vork`). SheepIt (free render farm) only for non-confidential work, and the owner
makes the account.

**Honesty rules:**
1. Always offer to try. Never say "we can't". Give the time and the quality to expect.
2. Put `est_time` and `est_quality` in the plan before the OK.
3. Test first: 1 frame (Blender) or 1 s (others) of each new kind of shot, then re-estimate.
4. Name a fallback for every slow shot and say what it loses.
5. Say plainly when it will not reach the target ("this won't look like a studio render on this laptop"),
   and still offer the attempt.
6. Write real render times back into §6 with the date.

## 7. Then

1. **Contact sheet:** one still per shot (HyperFrames still, Blender 1-frame test, app screenshot) → OK.
   Optional animatic: stills on the VO timeline (~1 min render) to check pacing.
2. **Build** cheap makers first; queue Blender renders in the background or overnight.
3. **Assemble** in one timeline, rhythm pass, one sound mix.
4. **Review** by a fresh subagent that did not build it: phone size, text time, VO sync, single message, CTA.
5. Fix, then finals, cutdowns and ratio versions.
