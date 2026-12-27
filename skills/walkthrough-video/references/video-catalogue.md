# Video catalogue: every kind of video we can make (built 27 Dec 2026, 76 kinds)

Step 0 of SKILL.md uses this file. Ask two things: **the goal** and **where it goes**. Then offer 3 to 5 matching kinds
from the menu below, each with its engine and whether it needs a cloud account or a person filming. Once the user
picks, follow that kind's route.

Sources: the research notes of 27 Dec 2026 in the side-session notes folder (`video-categories-research-2026-12-27.md`,
`github-video-skills-research-2026-12-27.md`, `x-video-workflows-research-2026-12-27.md`; X was read in the owner's Chrome, read-only, on 27 Dec 2026). Motion craft for kinds
built with motion: `motion-design.md`.

## 1. The menu: goal → kinds to offer

| Goal | Offer these (codes from section 3) |
|---|---|
| **Teach** (clients, users, staff) | A1 walkthrough · A2 tutorial · A3 onboarding series · B1 animated explainer · B2 whiteboard · J5 training module |
| **Sell** (a deal, a lead) | A5 sales demo · G1 personal prospecting video · G2 avatar video at scale · G5 ROI video · G3 proposal video · F1 testimonial |
| **Launch** (product, feature) | C1 launch film · C2 teaser · C3 countdown · A4 feature clip · K3 device-mockup loop · C5 partner / funding news |
| **Trust and brand** | E1 brand / manifesto film · E3 mini-documentary · F2 founder talking head · F4 culture / hiring · E5 Vision 2030 story |
| **Reach** (social) | I1 vertical short · I2 kinetic type · I3 motion poster · H2 social ad · H5 hook variants · J2 podcast / webinar clips |
| **Event** | D1 opener / stinger · D2 screen loop · D3 lower thirds and bumpers · D5 booth demo loop · D4 recap · C4 trailer |
| **Spectacle** | E2 cinematic short film · K2 3D hero loop · K7 music video · B4 isometric 3D explainer · E4 sizzle reel |
| **Explain tech** | A7 how it works · B5 data story · B6 map / route story · B7 maths / algorithm explainer (Manim) |
| **Faceless channel / content engine** | B8 paper collage · B9 stickman explainer · B10 documentary-style explainer · I1 vertical short · M2 animated icon set · J2 clips |
| **Edit my footage** | F7 talking-head auto-edit · J2 clips · D4 recap · F2 founder video |

**Where it goes sets the ratio and length.** Every kind makes one master, then cut-downs with safe zones:
- **LinkedIn:** 4:5 or 1:1, plus 16:9. About 80% watch muted (LinkedIn Creative Labs, July 2025), so burn in captions.
- **Reels, Shorts, TikTok, Snapchat, WhatsApp Status:** 9:16.
- **YouTube, website, event screen:** 16:9.
- **LED walls:** the venue's own pixel map.
- **Email:** a 2 to 4 s GIF or MP4 preview with a play button.

## 2. Routes (what makes each kind)

| Code | Route | Runs here? | How |
|---|---|---|---|
| **R** | Real app recording + this engine (Remotion) | Yes | This skill's phases: `record.mjs`, `timeline.mjs`, `finish.mjs`. Kind 1 or 2 rules |
| **H** | HyperFrames motion design (HTML, GSAP, Three.js) | Yes (CPU) | `hyperframes` skill and its `references/types/` (explainer, data, character, 3d, launch, music, vertical). Render with `sh "$ENG/hf.sh"`. `cinetic-studio` for launch ads, kinetic type, VFX and edit review. `remake-video` to remake a film the user likes; `rebuild-video` to make their own video editable |
| **D** | Data-driven template: one template, many renders | Yes | HyperFrames `--variables '{…}'` per row, or a Remotion composition rendered per record. Use for personalised, countdown and per-customer versions |
| **M** | Device mockup | Yes | `make-video-mockup` (filmed-laptop clip), `make-mockup-studio` (still), `get-device-frames` (device frames) |
| **AI** | AI-generated footage (Veo, Kling, Sora, Seedance, Runway, Wan, LTX) | Cloud: needs an account the user connects (Higgsfield or HeyGen through `/mcp`; fal or Runway after a yes) | Plan with `ai-film-director` (story, shot list, prompts, QC, festival craft) or `cinematic-director` (blocking, lens, director style lenses). Generate in the cloud tool, then edit and finish here |
| **AV** | Avatar or talking head, AI dubbing | Cloud: HeyGen (`/mcp`), or `media-use` | Disclose AI. Never present an avatar as a real customer |
| **F** | Filmed footage (a person with a phone or camera) + edit | The edit runs here; the filming is human | Edit with ffmpeg plus this engine's captions, or HyperFrames for graphics. Gaps and proposed tools in section 5 |
| **3D** | Three.js inside HyperFrames, or Blender | Three.js yes; Blender is slow on CPU and not installed | `hyperframes` 3d type; ray-traced glass method in `~/Projects/Internal Projects/event-screen-videos/research-v1000/3-glass-3d.md` |
| **S** | Sound | Yes | Music beds and SFX: `engine/sound.py`. Score to stems: `layered-sound`. Sound study: `sound-breakdown`. Voice: Kokoro af_heart (default), `voice-clone` (the user's own voice) |
| **X** | Installed 27 Dec 2026 | Yes | `video-explainer` (any topic, doc or URL → a ~1 min explainer, Motion / Illustrated / 3D styles; Gemini key optional) · `cinecode` (shorts, ads, music videos and cinematic films in code, Quick or Film mode, three.js and layered sound) · `huashu-motion` (launch films and explainers, picks a motion language, composes its own music, "point at the frame to change it"; command `~/.claude/skills/huashu-motion/bin/om`) · `remotion-*` (official Remotion skills: captions, maps, render, studio, best practices) · `auto-editor` (CLI: cuts silences from footage) · `three.quarks` (particles and VFX for three.js, in `~/Projects/video-editing-tools/libs`) · **Blender 5.3.1** (`~/Projects/video-editing-tools/blender-5.3.1/blender`, headless; slow here, see `director.md` §6) · `video-director` (storyboard, options rounds, motion spec) · `effectcraft` (vendor skill) · `motion-art-direction`, `animation-principles`, `shot-composition`, `color-motion`, `beat-sync-editing`, `logo-animation`, `motion-background` (iart-ai, MIT) · `references/adobe-knowhow/` (After Effects guides, scenario-labs + iart-ai, MIT) |
| **T** | Study a reference | Yes | posts.design in Claude in Chrome, Chrome window visible (`motion-design.md`). `watch` for a YouTube or local video. `launch-video-direction` and `launch-brief` once posts.design credits refill (22 Jan 2027) |

## 3. The catalogue (76 kinds in 12 families)

Each row: length and ratio · beats that work · what separates great from basic · route · needs.
"Person" means someone must film; "Cloud" means an account must be connected first.

### A. Product education (the real product)
| # | Kind | Length, ratio | Beats | Great vs basic | Route | Needs |
|---|---|---|---|---|---|---|
| A1 | Product walkthrough | 2–5 min, 16:9 | Problem in their words → a day in one person's life across 4–6 screens → result → next step | Real data; zoom on the click; chapters; one idea per scene | R (kind 1) | — |
| A2 | Tutorial / how-to | 1–4 min, 16:9 + 9:16 cut | Goal → steps numbered on screen → check the result → common mistake | One task per video; the title is the task; pause on the result. Educational video gets the highest engagement (Wistia, 22 Apr 2026) | R | — |
| A3 | Onboarding series | 30–90 s each, 3–6 videos | Welcome → first win in under 60 s → teaser for the next | "1 of 5" progress; the user's name (D); ends on one action | R + D (+ AV greeting) | AV optional |
| A4 | Feature update clip | 15–45 s, 16:9 + 1:1 | Before (the pain) → one gesture → feature name → where to find it | One job per clip; a sound on the click; UI at 2x | R or H | — |
| A5 | Sales demo | 3–8 min, 16:9 | Their stated problem → their data in the product → the number → next step | Tailored to their sector; cut every dead second. Product videos rated most impactful (Wistia 2026) | R (kind 2) + D | — |
| A6 | Clickable demo | web | Hotspot per step | Export the recorded screens as a click-through (Arcade / Supademo style) | R screens | — |
| A7 | How it works (tech) | 60–120 s, 16:9 | Input → the system builds up → output → trust / security line | An architecture that builds with the voice, using real components and real output; never stock dots and lines | H (+ 3D), or a `board` in R | — |

### B. Explainers (no product needed)
| # | Kind | Length, ratio | Beats | Great vs basic | Route | Needs |
|---|---|---|---|---|---|---|
| B1 | Animated explainer (fastest: `video-explainer`) | 60–90 s, 16:9 + 1:1 | Relatable person's problem → why it hurts → solution → 3 steps → proof → CTA | One visual metaphor carried through; VO written for the ear; cuts on the beat. 68% of marketers make explainers (Wyzowl 2026, via secondary coverage) | H (explainer type) | — |
| B2 | Whiteboard | 60–180 s, 16:9 | The hand draws each element as the voice says it | Strokes synced to words; minimal colour | R `board` scenes, or H | — |
| B3 | Character explainer | 60–120 s, 16:9 | Meet a character (a Saudi sales rep) → their day goes wrong → the product fixes it | Culturally right characters; the same character across videos | H character type (Lottie, AniCraft), or AI | AI optional |
| B4 | Isometric / 3D explainer | 45–90 s, 16:9 | Wide isometric city → push in to one truck → data overlays → pull back to the network | Camera moves instead of cuts; labels pop on arrival (fits Jawla) | H + 3D | — |
| B5 | Data / chart story | 30–90 s, 16:9 or 4:5 | One headline number → the chart builds → so what → source line | One number at a time; count-ups land on beats; source always on screen | H data type, D | — |
| B6 | Map / route story | 20–60 s | Saudi map → cities light up → routes draw → total | Real geography; Arabic city names | H | — |
| B7 | Maths / algorithm explainer | 1–5 min, 16:9 | Define → visualise → transform → conclude | Exact transforms (route optimisation, AI scoring) | H, or Manim (proposed install) | install |

| B8 | Paper-collage explainer | 30–90 s, 16:9 or 9:16 | Cut-out images layered at depths → parallax moves → captions | Real textures (paper edges, shadows); 3–5 depth layers; camera drifts (one of the 8 explainer styles shared on X, 2026-10-05) | H | — |
| B9 | Stickman explainer | 1–8 min, 16:9 | Script → one simple character acts each line | One consistent stick style; gesture per sentence; fast, cheap series (doorlessai/stickman-video-director, 14.5k stars, 1 GB repo) | H, or that skill (proposed) | install |
| B10 | Documentary-style explainer (Vox style) | 3–10 min, 16:9 | Question → archival-look evidence → map and chart beats → answer | Paper and print textures, highlighted quotes, maps that zoom, a calm VO (recreated with Claude per an X post, 2026-12-22) | H + B5 + B6; photos from public-domain archives (cinecode `asset_search`), Pixabay or the owner; paper/clipping comps in EffectCraft, plates in PhotoCraft | never copy news photos or clips |

### C. Launch and announcement
| # | Kind | Length, ratio | Beats | Great vs basic | Route | Needs |
|---|---|---|---|---|---|---|
| C1 | Launch film (also `huashu-motion`, `cinecode` ad mode) | 30–90 s (median 56 s), 16:9 + 1:1 + 9:16 | Hook in 2 s → tension → reveal → 3–5 one-gesture feature beats → proof → end card (logo + promise + URL) | One committed look; real UI early (84% do, per Revid catalogue of 58 films, 2026-12-17); music drives the cuts | H (kind 3) + R inserts (+ AI b-roll) | — |
| C2 | Teaser | 6–15 s, 9:16 + 1:1 | One mysterious frame → a sound hit → the date | Show almost nothing; one sound signature | H | — |
| C3 | Countdown series | 5–10 s each, 9:16 | Number → one hint → date | One template, rendered per day | D + H | — |
| C4 | Trailer | 30–90 s, 16:9 | Rising music → quick highlights → title cards → date | Title cards on downbeats; speed ramps | H + F | footage |
| C5 | Partner / funding news | 15–30 s | Two logos meet → the headline → what it means for customers | Logo lockup animation; one sentence; no stock handshakes | H | — |
| C6 | Milestone / year in review | 15–45 s | Count-up → three stats → thanks | Per-customer versions (D), GitHub Unwrapped style | H + D | — |

### D. Events and stage
| # | Kind | Length, ratio | Beats | Great vs basic | Route | Needs |
|---|---|---|---|---|---|---|
| D1 | Opener / keynote stinger | 60–120 s opener, 5–10 s stingers | Sound and light build → theme line → speaker name → cut to stage | Made for a dark room; sub-bass hits; the exact pixel map of the venue | H (+ 3D) | — |
| D2 | Screen loop | 15–60 s seamless loop | No story: slow motion, brand pattern, logo every N seconds | A perfect loop point; no small text; works silent | H / 3D | — |
| D3 | Lower thirds and bumpers | 3–8 s each, with alpha | In → hold → out | Exported with transparency; Arabic and English | H | — |
| D4 | Event recap | 60–120 s, 16:9 + 9:16 | Arrival → energy → key quotes → crowd → next date | Cut on the music; real sound bites | F | person |
| D5 | Booth demo loop | 30–90 s loop | Feature beats with big captions, no VO | Readable from 3 m; loops cleanly (LEAP, GITEX) | R + H | — |

### E. Brand and cinematic
| # | Kind | Length, ratio | Beats | Great vs basic | Route | Needs |
|---|---|---|---|---|---|---|
| E1 | Brand / manifesto film | 60–120 s, 16:9 (2.39:1 optional) | A truth about the world → the tension → "we believe" → proof images → the line | Written like poetry, read slowly; real faces and places; product barely appears (Anthropic "Keep thinking", 90 s, 18 Sept 2025) | F + AI b-roll + H type | cloud or person |
| E2 | Cinematic short film | 1–5 min, 2.39:1 or 16:9 | Three acts: setup → turn → resolution | Shot list with lenses and moves; consistent characters; layered sound; one grade (Kalshi's Veo 3 ad, aired 11 June 2025, under $2,000 of generation; NPR, 23 June 2025) | AI via `ai-film-director` / `cinematic-director`, edit here | cloud |
| E3 | Mini-documentary / customer story | 2–5 min + 60 s cut | Who they are → the old struggle → the choice → life now → the number | Interview lit well; b-roll of the real place; let silence breathe. Authentic emotion gave 78% more engagement than staged (LinkedIn Creative Labs, July 2025) | F (+ R inserts) | person |
| E4 | Sizzle / mood reel | 30–60 s | Fast montage on music → title cards | Music-first edit; speed ramps; no VO | F + AI + H | footage |
| E5 | Vision 2030 story | 60–90 s | The kingdom then → now → our part → the future | Respectful local imagery; Arabic-first VO; no misuse of official logos | F + AI + H | cloud or person |

### F. People and trust
| # | Kind | Length, ratio | Beats | Great vs basic | Route | Needs |
|---|---|---|---|---|---|---|
| F1 | Testimonial / case study | 30–120 s | Name and role → the problem → the result with a number → the recommendation | A real customer only, never AI; the number as a graphic | F + H graphics | person |
| F2 | Founder talking head | 30–90 s, 9:16 or 4:5 | Hook line in 3 s → one idea → one story → one takeaway | Eyes to lens; word captions; jump cuts on breaths; punch-ins; b-roll every 5–8 s. Executives on camera drew 53% more engagement (Creative Labs 2025) | F + captions | person |
| F3 | Expert clip | 60–180 s | Question → answer → example on screen | Face and screen split; a diagram on screen | F + H | person |
| F4 | Culture / hiring | 60–120 s | A day at Tamkeen → why people stay → open roles | Real team, natural sound | F | person |
| F5 | Build in public | 30–90 s, 9:16 | "What we shipped this week": screen + face | Raw is fine; real commits and screens | F + R | person |
| F6 | Staff advocacy clip | 15–45 s, 9:16 | Personal hook → the product → why they're proud | A caption template so every clip looks on-brand | F + D | person |

| F7 | Talking-head auto-edit | 30–90 s, 9:16 or 16:9 | Whole clip analysed → audio cleaned → silences and repeats cut → captions → b-roll and text | Footage-first order, as in HyperFrames Auto-Edits (2026-12-09); punch-ins on key lines; word captions | F (`auto-editor` installed; proposed: video-use, ffmpeg-skill) | footage |

### G. Sales and outbound
| # | Kind | Length, ratio | Beats | Great vs basic | Route | Needs |
|---|---|---|---|---|---|---|
| G1 | Personal prospecting video | 45–90 s | Their name and company → what I noticed → one idea → the ask | Thumbnail shows their site and name; under 90 s | F (screen + webcam) or AV | person or cloud |
| G2 | Avatar video at scale | 30–60 s | Hi [name] → [company] insight → offer → CTA | Founder voice clone; disclose AI. AI-avatar personalised video got 9.4% higher CTR than personalised image ads on WhatsApp (Kumar & Kapoor, *Marketing Science* Frontiers, field test with 21,000+ consumers) | AV + D | cloud |
| G3 | Proposal video | 2–4 min | Their goals → our plan → timeline → next step | Animated slides with their logo; chapters | H + R | — |
| G4 | Meeting follow-up | 60–120 s | What we heard (their words) → the agreed next step | Short; their exact phrases | F or AV | person or cloud |
| G5 | ROI / business case | 45–90 s | Their numbers in → the sum animates → the saving | Numbers from their data, formula shown | D + H | — |

### H. Ads
| # | Kind | Length, ratio | Beats | Great vs basic | Route | Needs |
|---|---|---|---|---|---|---|
| H1 | Pre-roll / bumper | 6 s, 15 s, 30 s | Brand or problem in 0–5 s → payoff → CTA | One message; the logo early only for skippable ads | H / AI / F | — |
| H2 | Social feed ad | 15–30 s, 1:1 / 4:5 / 9:16 | Insight or stat hook → product moment → proof → CTA | Captions burned in; insight first, logo later. 31–60 s brand films beat 6 s by 61% (Creative Labs 2025) | H / R / F | — |
| H3 | UGC ad (real creator) | 15–45 s, 9:16 | Creator hook → problem → "I tried X" → demo → result | Shot on a phone; native text styles | F | creator |
| H4 | AI UGC-style ad | 15–30 s, 9:16 | Same as H3 | For testing hooks cheaply. Keep product shots real (R) and disclose AI. 83% say they can spot AI video and 36% say it lowers trust (Animoto, 21 Jan 2026) | AI / AV | cloud |
| H5 | Hook variants | 3–5 s hooks on one body | Hook swaps over one body | A render matrix (D); the first 3 s decide (arXiv 2602.22299, 25 Feb 2026) | D + H | — |
| H6 | Product-in-world ad | 15–30 s | Scene → use → outcome → logo | AI scene with the real UI on the screen (M) | AI + M + H | cloud |
| H7 | Retargeting reminder | 6–15 s | "Still thinking about X?" → one benefit → CTA | Per segment (D) | H / D | — |

### I. Social short form
| # | Kind | Length, ratio | Beats | Great vs basic | Route | Needs |
|---|---|---|---|---|---|---|
| I1 | Vertical short / reel | 15–60 s, 9:16 | Hook 0–3 s → payoff → loop back | Platform safe zones; word captions; a loopable end. Short-form ranks as the top ROI format (HubSpot 2026, 49% put it in their top 3) | H vertical type, F, R cut | — |
| I2 | Kinetic typography | 10–45 s | Words land on VO or music beats; the key word scales | Type hierarchy; Arabic shaped right (RTL) | H, `cinetic-studio` | — |
| I3 | Motion poster | 5–15 s loop, 1:1 / 4:5 | A layered poster with subtle parallax | 2–3 moving layers; seamless loop | H (+ `copy-post-style`) | — |
| I4 | Carousel to video | 20–45 s, 4:5 | One slide per beat | Transitions on the music | H | — |
| I5 | Trend / meme format | 7–20 s, 9:16 | Trend template → B2B twist | Local humour; check audio rights | F + H | — |
| I6 | Quote / stat card | 6–15 s, 1:1 | Quote types on → attribution → logo | Large type; attribution always | H | — |
| I7 | Faceless text story | 20–60 s, 9:16 | The story in captions over UI or b-roll | Captions at reading speed | H + R or AI b-roll | — |

### J. Long form and repurposing
| # | Kind | Length, ratio | Beats | Great vs basic | Route | Needs |
|---|---|---|---|---|---|---|
| J1 | Webinar / live | 30–45 min | Agenda → teach → demo → Q&A → offer | Graphics package (D3); chapters after. 31–45 min replays get 2x the engagement of shorter ones (Wistia 2026) | F + H | person |
| J2 | Webinar / podcast clips | 30–90 s, 9:16 + 1:1 | The one strongest idea, captioned | Moments picked from the transcript; speaker reframed to vertical | F + captions (proposed: openshorts, auto-editor) | footage |
| J3 | Video podcast | 20–60 min | Intro → guest → segments → outro | Branded intro sting (K1) | F + H | person |
| J4 | Thought-leadership series | 3–8 min + clips | Same open → topic → takeaway → same close | The repeatable template is the brand | F + H | person |
| J5 | Training module | 3–10 min each | Objective → lesson → check → summary | One presenter (human or avatar); quiz cards | R + AV + H | AV optional |

### K. Brand assets and 3D
| # | Kind | Length, ratio | Beats | Great vs basic | Route | Needs |
|---|---|---|---|---|---|---|
| K1 | Logo sting | 2, 4 and 6 s, all ratios | Build → reveal → settle | Paired with a sound logo | H (+ 3D) | — |
| K2 | 3D hero loop | 5–15 s loop | Slow orbit of a device or object | Plausible light; seamless loop; under 5 MB for the web | 3D in H | — |
| K3 | Device-mockup loop | 6–20 s | Camera glides over a real device | Real UI; lens blur; hard cuts between angles | M | — |
| K4 | Abstract brand loop | 10–30 s loop | No story | Brand colours, shader motion, low contrast | H | — |
| K5 | Animated thumbnail / GIF | 2–4 s | One motion | Small file; play button for email | H / ffmpeg | — |
| K6 | Caption and subtitle pack | every video | — | Arabic and English SRT plus burned-in styles; RTL correct | R / H | — |
| K7 | Music / lyric video | 2–4 min | Follows the song (verse, chorus) | Cut on the beat; lyrics as kinetic type; rights to the track | H music type + S (`layered-sound`) | track rights |
| K8 | 3D what-if explainer short (Zack D. Films style) | 30–60 s, 9:16 | "What happens if…" hook in 1 s → 3D cause-and-effect shots, 1 to 2 s each → surprising payoff → loop back | Fast punchy VO, big captions, close 3D camera on the object, realistic materials | 3D (Blender EEVEE for hero shots, three.js for the rest) + H captions; plan per shot in `director.md` | Blender time: ~10 to 60 min per 5 s EEVEE shot here; say so and offer the three.js version |

### M. Content engines and code-built cinema (trending on X, late 2026)
| # | Kind | Length, ratio | Beats | Great vs basic | Route | Needs |
|---|---|---|---|---|---|---|
| M1 | Code-built cinematic short (`cinecode` Film mode) | 30–90 s, 2.39:1 or 16:9 | Three acts, shot list, a camera that moves like a real one | No generation credits: built in HTML / three.js or Blender driven by the agent (Leonxlnx/escapement, a 36 s short; sarpstar/cinecode) | H + 3D, or Blender MCP (proposed) | — |
| M2 | Animated icon set | 1–3 s each | Draw-on → settle → loop | Every icon in one style and stroke; used inside explainers and UI films (kubai-icons, 2.4k stars, licence unclear) | H | — |
| M3 | Long-form AI animation (episode or series) | 5–60+ min | Script split into scenes → consistent characters → narration → music | Character consistency is the hard part. Most bookmarked AI-video post found on X (115k, 2026-12-25). Story rights and AI disclosure first | AI via `ai-film-director` + Higgsfield | cloud |
| M4 | Variant engine (10 demos, many hooks) | any | Research the product → make 10 variants → pick the best | One template, many renders; measure, keep the winner (Remotion skill workflow, X 2026-01-22) | D + R or H | — |

### L. Arabic and localisation (on top of every family)
- **Arabic first:** write in Arabic, don't translate. Saudi dialect for social, MSA for formal. RTL layouts; IBM Plex Sans Arabic or Noto Kufi with proper shaping.
- **Dubbing with lip-sync:** HeyGen (Saudi Arabic is listed, quality untested). Only when the face is large on screen.
- **Bilingual captions:** two tracks; never mix RTL and LTR on one line without bidi handling. `sayAr` in this engine gives Arabic captions under an English voice.
- **Arabic voice:** Kokoro's Arabic is limited. Check before promising; otherwise a cloud TTS or a human voice.

## 4. Rules that hold for every kind
1. **Never AI-generate customers, testimonials or people presented as real.** Disclose avatars and AI footage. 36% say AI video lowers brand trust (Animoto, 21 Jan 2026).
2. **Hook in the first 3 to 6 s with an insight, stat or question, never the logo.** Captions on every social cut. About 80% of LinkedIn video is watched muted (Creative Labs 2025).
3. **Real people beat faceless.** On LinkedIn, executives drew 53% more engagement, experts 40% and face to camera 34% (Creative Labs 2025). Offer F2 or F3 alongside motion kinds.
4. **One master, then every cut-down** (16:9, 1:1, 4:5, 9:16) with safe zones.
5. **Use real numbers and real UI only.** No stock motion (`motion-design.md`). Ask before any cloud spend, account sign-up or download.

## 5. Gaps today and proposed tools (each needs the user's yes first: say why, and why the installed tools can't do it)

**Installed on 27 Dec 2026** (after the owner's yes; files read before install):
- `remotion-dev/skills`, `petergyang/video-explainer`, `sarpstar/cinecode`, `alchaincyf/huashu-motion`
- `three.quarks` 0.18.0 (npm)
- `auto-editor` 31.13.0 (uv tool)

Remotion is free only for organisations of up to 3 people (remotion-license skill). Check whether Tamkeen or Aidapt
needs a Company License before client work.

**Still proposed:**
Full list with stars, licences and dates: `github-video-skills-research-2026-12-27.md` §7.

| Gap | Proposed | Size | Note |
|---|---|---|---|
| Editing raw footage by chat (F, J2) | `browser-use/video-use` | ~1 MB | Needs an ElevenLabs key |
| | `kajisho5/ffmpeg-skill` | small, +250 MB speech | Local |
| Long video → vertical clips (J2) | `mutonby/openshorts` | Docker image, ~2 GB | CPU |
| Missing HyperFrames skills (registry, slideshow, reverse-any-video, style-sampling, remotion-to-hyperframes, figma) | Copy from a local HyperFrames package if present | — | `skills update` clones 600 MB and failed on 27 Dec |
| Style libraries | `video-shotcraft` (~210 MB), `doorlessai/explainer-video` (~300 MB), `explainroo`, `diffusionstudio/lottie` | | |
| Maths explainers (B7) | Manim CE + `adithya-s-k/manim_skill` | ~400 MB with LaTeX | |
| 3D (K2, B4) | Blender installed 27 Dec 2026 (headless bpy scripts). `ahujasid/blender-mcp` still proposed | needs the window open (RAM) | GPL-3.0 |
| Cloud generation (AI) | `fal-ai/fal-mcp` (verify first: only 2 stars), or connect Higgsfield / HeyGen through `/mcp` | none local | Pay per use |
| Stickman series (B9) | `doorlessai/stickman-video-director` (MIT, 14.5k) | 1 GB | Only if wanted (disk) |
| YouTube channel skills (hooks, scripts, research) | `Jakeschincariol/youtube-agent-skill` (MIT, 11.9k), `TubeLabHQ/youtube-research-skills` (MIT) | small | For a faceless or founder channel |
