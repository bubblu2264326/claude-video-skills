# Motion design reference (built 27 Dec 2026)

Read this before planning any kind 2 (demo with designed moments) or kind 3 (launch / event film) video, and
before adding any motion to a kind 1 walkthrough. Full notes with every source: the session notes of
27 Dec 2026 (`web-research-2026-12-27.md`, `event-screen-videos-distilled.md`), and the event-films project
`~/Projects/Internal Projects/event-screen-videos` (`DIRECTION.md`, `tutorial-study/PLAYBOOK.md`,
`research-v1000/`, `reference-study/`).

## Why our videos looked basic (do not repeat)

The old defaults (Hook counter, DataFlow dots and lines, Statement icon cards, floating skeleton cards, a glowing
dark backdrop) match the stock look of a popular Remotion community prompt, "Launch video on X" (Remotion
prompt gallery, about early 2026). That look is macOS window chrome on every scene, particles and a faint grid,
orbiting icons, springs on everything, the same fade + scale 0.95 between every scene, and one music bed at 40%.
Many videos share it, so ours looked like everyone's.

The owner said it in his own words (Dec 2026):
- "good enough for demo walkthrough, not for playing in events"
- "animations acting as fillers, not depicting any message"
- dark glowing glass is "AI slop … make it look like real apps"
- stock-advert music is "too basic, every video nowadays has this"

**Rule: every moving thing proves one spoken line. If it only decorates, cut it.**

## Kind 1: simple narrated walkthrough (real app only)

1. **Length:** one viewer, one job. 60 to 90 s for sales; chapters under ~6 min for tutorials (Guo, Kim, Rubin, L@S 2014, 6.9 M edX sessions). Flows of 3 to 5 steps complete best, at 58 to 59% (Navattic State of the Interactive Product Demo 2026, >40,000 demos).
2. **Opening:** say what they will see, outcome first. An intro chapter raised play rate 72% (Arcade top-1% benchmarks, updated 2026-11-04). Never the same hook twice.
3. **Zoom:** one camera move per spoken idea, landing on what the voice names.
   - Pan & zoom appears in 80% of top demos (Arcade 2026).
   - Click markers and magnifier zooms made learners 10.5% faster (Demo2Tutorial, Bai et al., arXiv 2026-06-02, n=20).
   - Signal a move before it happens. Fade highlights after about 1 s (Poh et al., "Show It, Don't Just Say It", CHI '26, arXiv 2026-03-03).
   - Cues like highlights raise retention, g≈0.53 (Schneider et al. 2018 meta-analysis, 103 studies; figure from a secondary summary).
4. **Words:** 25 to 30 per step or caption chunk (Navattic 2026; Arcade advises under 30). Captions match the voice word for word. Caption use is up 572% since 2021 (Wistia State of Video 2025, 2025-03-26, >14 M videos).
5. **Sound:** a quiet bed under the voice, plus a tick on clicks. Sound added 8% play rate (Arcade 2026).
6. **Frame:** the light real-app look (`look: "light"`, the default): light surface, hairline borders, brand colour as accent only. 100% of top-1% demos are on-brand (Arcade 2026).
7. **No motion b-roll scenes.** Only the app, the breadcrumb, zooms, drawings, captions, and a short title and logo lockup at start and end. A concept that needs explaining is a `board` (whiteboard), drawn with the voice.

## Kind 2: product demo with 1 to 3 designed moments

Everything in kind 1, plus up to 3 moments where the app alone cannot carry the line. Each moment:
- **is built from the product's own UI.** One object proves one line: a real row fills, a status chip flips from "Pending" to "Approved", a real total updates. Use the app's real screenshots, colours and fonts; never abstract icons or skeleton bars.
- **is planned from 2 or more references** found on posts.design in Claude in Chrome (method below). Write down which move you are borrowing and from where.
- **uses one of these moves** (from `tutorial-study/PLAYBOOK.md` and our reference films):
  - **Start close, pull back:** open on the control at 75 to 85% of frame width, then pull back in about 0.5 s with a short defocus (Cohere North 2).
  - **Staggered build:** elements switch on 0.3 to 0.8 s apart, 5 frames between items, text 2 frames apart. Things arrive at 115 to 135% scale and settle in 8 to 12 frames.
  - **Type with a job:** the cursor types the headline; a word swaps inside a selection highlight; the sentence opens a gap where the UI runs. Colour the entrance (3 to 6 frames of brand colour), then settle to ink.
  - **Bridge, not fade:** push through an object (2.4x in 7 frames), match-cut at peak speed, or make the last frame of one scene the first frame of the next.
  - **Hold drift:** nothing stops dead. Drift 100% → 96% over a hold.
- **Easing:** influence about 80% (After Effects' default is 33%). Never one spring preset for everything.

## Kind 3: launch or event film

Engine: **HyperFrames** (HTML + GSAP + Three.js), run locally with `sh "$ENG/hf.sh" …`, never the Remotion stock
scenes. Read the `hyperframes` skill first. EffectCraft (MCP) for After Effects-style passes, FilmCraft or ffmpeg
to assemble and mix. Process: references, then brief, storyboard, a 5 to 10 s proof or stills for the user, then
build, render, and QA.

**Patterns (with sources):**
1. **Length and shape.** Median 56 s; 84% show the real product UI early; 67% use kinetic type, with one feature and a few words per beat, then a hard cut. End card is logo + one-line promise + URL. (Revid "Launch Video Patterns: 58 Films", catalogue of X launch films, as of 2026-12-17.) Event openers and teasers run 15 to 25 s.
2. **Pick the opening per film.** Product first 31%, mystery tease 28%, bold claim 19%, logo 16%, problem first 7% (Revid 2026). The hook lands inside 2 s (Steve Lemuel, Raycast teaser case study, Contra, 2026-05-07). Openings the owner liked: question hooks ("What if every order was answered?").
3. **Key motion by hand.** Basement's Vercel Ship film keyed every pose by hand with no templates, animated on twos, blocked the camera in an animatic, tuned timing on prerenders, and graded once ("Behind the Ship", 2025-06-04).
4. **Payoff first, then the build, then the payoff again.** The Vercel "vgpu" film (posts.design, posted 2026-12-24, 20 s, studied frame by frame at 30 fps):
   - It opens on the finished render, then rewinds through labelled build stages: wireframe, mesh, one ray with its angle drawn, the spectrum, the glass.
   - Every stage carries a mono code label and a metric (`prismMeshData()` · `590 triangles`).
   - Stage changes land on 2.5 s sound accents over a 120 BPM pulse.
   - No hard cuts: one continuous camera with holds of 0.8 to 1.9 s between motion peaks. It ends on its opening frame, so it loops.
5. **A structure the audience learns.** NVIDIA "I AM AI" runs chapters of 21 to 24 s. Cohere North 2 alternates type (3 to 4 s) and product proof (5 to 7 s), six times.
6. **Ramp, then breathe.** Wonderful "Wonders" runs shots from 1.5 s down to 5 frames, then a held breath. The Anthropic IPO film holds a 3 s breath shot before the proof, and the sound drops about 20 dB under the last line.
7. **Type at venue scale.** Hero type at 12% of frame height or more, up to 55 to 65% (Databricks names). 1 to 4 words a screen. Verb-first lines of 4 to 9 words (Cohere). Text stays up at least 0.5 s + 0.3 s a word.
8. **One brand shape** as mask and iris (Databricks hexagon iris, 12 frames). One hue per beat; the brightest thing at the centre (AMD CES 2026 opener: 13 shots, average 0.71 s, 3-frame flash accents).
9. **Real-app UI, not glow.** Light surfaces, hairline borders, 6 to 8 px radii, Inter at real sizes, dense believable data, brand colour as accent only. No neon, no giant pills, no illustrated 3D toy scenery (owner, Dec 2026).
10. **Sound per action.** A sound on every UI action over a bed measured on a beat grid; cut within 1 frame of the beat. The film must work silent. Check every music licence (Pixabay and borrowed tracks were not cleared before).
11. **Finish.** One layer over everything: brand-colour soft-light wash (10 to 25%), a vignette, grain at 5% seeded by frame. Motion blur with a 180° shutter only for the final render.

## posts.design references, studied in Claude in Chrome

The owner's rule (27 Dec 2026): use posts.design through **Claude in Chrome**, not the MCP (its Free credits run out),
and only for kind 2 and 3. **The Chrome window must be visible** (not minimised); hidden, screenshots time out and the
page runs at under 1 frame a second.

1. Open `https://posts.design/?category=announcement&format=video&sort=recent` (or search a brand or style), and pick 3 to 5 films close to the product and the kind.
2. On a film's page the `<video>` is same-origin, so in-page JavaScript can step it at 30 fps:
   - For every frame (`currentTime = (f + 0.5) / 30`, await `seeked`), draw it to a 96 px canvas and record the mean pixel change against the previous frame. That gives **cuts** (big spikes), **holds** (runs under ~0.8) and **motion per second**.
   - Fetch `video.currentSrc` and decode it with `OfflineAudioContext.decodeAudioData`. RMS per 1/30 s gives **loudness**, and +6 dB jumps give **onsets**. The spacing of onsets gives the **BPM** and the accent pattern.
   - Draw a **contact sheet**: seek to one time per second (or around each cut at every frame) and tile frames on a fixed canvas over the page, then take a Chrome screenshot of it.
   - Long loops cannot return inside one call: start the async function without `await`, store the result on `window`, and read it in a later call. Strings come back cut at 1,000 characters, so return compact numbers.
3. Write down per film: hook (first 2 s), beat lengths, cut count, type size and treatment, colour, camera, transitions, sound (BPM, accents, drops), and end card. Then name the 2 or 3 moves to borrow. The work stays its maker's: study it, never reuse its footage, logos or words.

## Automatic QA for kind 2 and 3 (before showing the user)

- `ffmpeg -vf freezedetect=n=-60dB:d=0.5` (no freeze over 0.5 s, unless it is a held breath) and `blackdetect`.
- Text contrast 4.5:1 or better. White on teal #11A8A0 is 2.94:1 and fails; ink on teal is 6.03:1.
- Cuts within 1 frame of the beat grid. Measure the BPM; never assume it.
- Encode with bt709 tags, or the teal shifts between screens.
- A fresh reviewer gets only the MP4 and a list of named faults with timecodes, never a score.
