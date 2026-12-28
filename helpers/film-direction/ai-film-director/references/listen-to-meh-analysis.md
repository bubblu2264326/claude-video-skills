# Case Study — "Listen to Meh" (PURGA Studio)

1st Place, Higgsfield Global Film Festival 2026 (6,269 submissions → 50 shortlisted → 14 winners).
Jury criteria: **Directing & Storytelling · Visual Craft · Sound & Editing · Originality & Concept**.

Source: https://www.youtube.com/watch?v=1KdX9Ej9190 (1920×1080, 24 fps, 5:30, no dialogue).
Measured with `scripts/analyze_film.py`: 65 shots via scene detection, per-shot frame contact
sheets, 3-second loudness curve. (The film itself is not distributed with this skill.)

Logline: *An old gaucho's routine is interrupted, again and again, by a black sheep that keeps
climbing onto his roof. He tries everything to get rid of it — until the flood comes, and he
understands it was warning him.* Title = pun: "Meh" (the bleat) / "Me".

---

## 1. Structure (timecoded)

| # | Time | Sequence | What happens | Craft notes |
|---|------|----------|--------------|-------------|
| 1 | 0:00–0:06 | **Black** | Sound only (wind, night) | Sound before picture. Pulls the viewer in to *listen* — the theme, before a single frame. |
| 2 | 0:06–0:26 | Wake | WS bedroom: oil lamp amber vs window blue. Overhead CU in bed. MS in doorway, half in shadow. | Establish man, solitude, routine, two-tone palette (warm interior / cold outside). |
| 3 | 0:26–0:52 | The Problem | Profile at dawn → OTS reveal: black sheep on corrugated roof → deadpan CU → same OTS again → he climbs. | **Reveal through OTS.** Reaction CU sells the comedy; face does the acting, no words. |
| 4 | 0:52–1:09 | The Fix | Carries it down the ladder, drops it in the pen among *white* sheep, mends the fence (low wide through grass). | Black sheep among white = outsider/visual symbol. Problem "solved". |
| 5 | 1:09–1:23 | Repeat #2 | Chimney smoke; sheep on roof again (same OTS framing); carry back; inside, washes face, hands over face. | **Repetition with identical framing** — audience learns the pattern, laughs on recognition. |
| 6 | 1:23–1:45 | Escalation montage | Roof again (high angle), pen, fire, mate/cigarette, seen through window (frame-in-frame), walks wide past windmill/house, leans on post. | Shorter shots, rhythmic routine. Wide shot establishes **the geography that pays off at the end**. |
| 7 | 1:45–2:21 | Decision | Takes the rope from the wall. Sits by fire: 7 s held CU, slow push, grim face. Audio drops to ~-45 dB. | The quiet before the turn. Held face = decision made, never spoken. |
| 8 | 2:21–2:46 | Exodus | **Aerial of the estancia. Score enters (+20 dB jump).** Rides (OTS) toward a lone ombú tree; storm wall with blood-red horizon; tiny rider under huge tree. | Act break marked by sound, scale and colour at once. Nature is foreshadowing — audience sees the storm, he doesn't. |
| 9 | 2:46–3:16 | The Grave | **Same locked-off wide through the tree branches, 5×** (digging progresses between cuts). Inserts: digging CU with the tied sheep behind him. He collapses *into the hole* (overhead: a man lying in his own grave). Climbs out — sheep gone. | Repeated static setup = time compression + cheap/consistent for AI. Ironic image: he digs his own grave. |
| 10 | 3:16–3:36 | Storm Ride | Lightning wide; galloping profile; rain drops on lens; top-down aerial, tiny rider; house far away. | Peak kinetic energy. Darkness + rain hide generation artefacts. |
| 11 | 3:36–3:52 | Return | From inside the dark barn, door frames the house (frame-in-frame); he arrives in silhouette, unsaddles. | Silhouettes = consistency-safe, graphic, tense. |
| 12 | 3:52–4:08 | The Rifle | Rifle off the wall; low tracking on feet through puddles; from behind, aiming at the sheep on the roof. | Classical suspense: the gun, the walk, the aim. |
| 13 | 4:08–4:25 | **THE HOLD** | **One 16.5 s close-up — the longest shot in the film.** Anger → trembling → tears → laughter. | The emotional climax is given the most screen time and zero cuts. Trust the face. |
| 14 | 4:25–4:50 | Revelation | Reverse: **the whole flock and his horse are on the roof.** He understands — arms wide to the rain, spins, throws his hat, collapses face-down in the mud. | The pattern breaks: one sheep → all of them. Payoff of the mystery, catharsis, surrender. |
| 15 | 4:50–5:00 | **Black, 10 s** | Sound dips then swells. | **The flood itself is never shown.** Elision lets the audience imagine the disaster. |
| 16 | 5:00–5:30 | Aftermath | Golden backlit sheep silhouette → ECU of the black sheep's eye (looking at camera/us) → he sits on the roof among the flock, the black sheep nuzzles him → extreme wide: the estancia flooded to the horizon, windmill, sun. Small credit "A FILM BY PURGA STUDIO". Fade. | **Bookend:** the final wide mirrors the 2:21 aerial — same place, transformed. Warm gold after cold teal = resolution. |

Three-act proportions: Setup 0:00–2:21 (43%) · Confrontation 2:21–4:25 (38%) · Climax/Resolution 4:25–5:30 (19%).

---

## 2. Editing & rhythm (measured)

- 65 shots / 330 s → **average shot length ≈ 5.1 s**. Most shots are ~4–5 s or ~8–10 s — the
  native clip lengths of AI video generators. They designed *to* the tool's limits, not against them.
- Short shots (≤3 s) cluster at: the first reveal, the montage, the grave collapse, the rifle.
- Longest shots are reserved for meaning: 16.5 s face (climax), 15.9 s final wide (resolution),
  12 s fireside push-in (decision), 11 s storm ride.
- **Repeated setups** (roof OTS ×3, tree wide ×5) create rhythm, comedy and time-compression,
  and guarantee visual consistency.
- Two hard drops to black (open and pre-resolution) frame the film like breaths.

## 3. Sound design (measured loudness)

| Section | Level | Reading |
|---|---|---|
| 0:00–2:20 | -35 to -46 dB | Diegetic ambience only: wind, sheep, fire, footsteps. Intimacy, routine, comedy. |
| 2:21 | **+20 dB jump** | Score enters on the aerial — the act break is *heard*. |
| 2:21–4:48 | -17 to -27 dB | Sustained score + storm; peaks at the face hold and the revelation. |
| 4:51 | -42 dB | Near-silence on black: the flood. |
| 4:57–5:10 | → -17 dB | Swell into golden dawn — release. |
| 5:10–5:30 | fade to -43 dB | Long decay under the title. |

Lessons: **withhold music for ~40% of the runtime** so its entrance means something; use silence
as the biggest "sound"; no dialogue → the film plays in any country without subtitles.

## 4. Visual language

- **Colour script:** blue-hour + amber lamp (night) → pink/peach dawn (comedy) → warm interiors
  (routine) → violet storm with blood-red horizon (threat) → steel/teal desaturation (rain, crisis)
  → backlit gold (rebirth). Each act has its own palette; transitions are motivated by weather/time.
- **Character design:** stylised caricature (huge nose, deep wrinkles, beret, bombachas) in a
  photoreal world. Avoids the uncanny valley, reads instantly, stays consistent across 60+ shots.
- **Cultural specificity:** Argentine pampas — gaucho, mate, fogón, corrugated roof, windmill,
  ombú tree, horse. Specific detail makes the fable feel authentic and therefore universal.
- **Small world:** 1 human, 1 horse, a flock; 4 locations (house, pen, barn, tree). Fewer
  variables → stronger continuity.
- **Composition habits:** OTS reveals; frame-in-frame (window, barn door); foreground layers
  (grass, branches); extreme-wide "tiny human vs nature"; low angles against sky; silhouettes.
- **Lens feel:** shallow depth of field, rain on lens, sun flare, slow push-ins. Camera mostly
  locked or slow; fast movement only during the storm ride.

## 5. Why it won — mapped to the jury criteria

| Criterion | What earned it |
|---|---|
| Directing & Storytelling | Simple fable, one clear want (get rid of the sheep), escalating attempts, a twist that reframes everything, a clear theme ("listen"). Fully wordless performance. |
| Visual Craft | Consistent character over 65 shots, act-based colour script, purposeful compositions, bookended geography. |
| Sound & Editing | Withheld score, silence on black, repetition rhythm, longest shot = climax. |
| Originality & Concept | Pun title, absurd-but-plausible premise (sheep on a roof), animal as unheeded prophet, disaster shown by elision. |

## 6. Transferable rules (extracted)

1. One character, one want, one obstacle, escalate it three times, then flip its meaning.
2. Plant a mystery in the first minute; answer it with a single image in the last minute.
3. Teach the audience a visual pattern (identical framing) — then break it.
4. Show the consequence, not the catastrophe. Cut to black where the budget/tool would fail.
5. Bookend: open and close on the same place, transformed.
6. Give the emotional pivot the longest uncut shot in the film.
7. Hold back the score; let its entrance mark the act break.
8. No dialogue unless it's essential — wordless films travel worldwide.
9. Design every shot to the generator's strengths: 4–5 s / 8–10 s, simple motion, faces and
   silhouettes, weather and darkness to hide artefacts.
10. Specific culture, universal feeling.
