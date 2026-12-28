# Case Study — "LILY" (Zoubeir Jlassi, Tunisia)

Winner, **Global AI Film Award — $1,000,000** (1 Billion Followers Summit × Google Gemini, Dubai,
January 2026). ~3,500 applications → 12 finalists → 1 winner.
Rules: ≥70% generative AI from Google tools (Veo, Imagen/Nano Banana, Flow) or Gemini-based
platforms, **verified by Gemini on the shortlist**. Stated aim: impactful films that promote
**humanitarian values and cultural connection**; reported jury focus: innovation + story + ethics
over technical complexity.

Source: https://www.youtube.com/watch?v=kmvl-OH-sw8 (Arabic version, 720p, 24 fps, 9:01 incl.
credits; original version in French). Measured with `scripts/analyze_film.py --subs`: 115 shots,
burned-in subtitle strips, contact sheets, 3-second loudness curve. (The film itself is not
distributed with this skill.)
Tools credited at the end: Google Gemini, Veo 3 / 3.1 (Flow), Nano Banana Pro, ElevenLabs,
AI lip-sync, original score.

Logline: *A lonely archive clerk talks to a bloodstained rag doll he calls Lily. The doll
accuses him of being a killer. He throws her away — then chases the garbage truck to get her
back, learns her real name, and turns himself in for the hit-and-run he has been hiding.*

---

## 1. Structure (timecoded)

| Time | Sequence | What happens | Craft notes |
|---|---|---|---|
| 0:00–1:23 | Routine (cold open) | Shower (feet ECU), coffee + cigarette, café in a rainy Tunis street, archive office, "FREEDOM" graffiti, green tram, buys a **girl's pink dress**, dark alleys home. "I'm here, Lily." | Specific city as character. Misdirection: a single man buying a child's dress raises a question. |
| 1:23–1:28 | **Title card** | Doll on the sofa, **blood on her dress**, "LILY". | The title card *is* the hook: the stain plants the crime 7 minutes before it's explained. |
| 1:37–3:35 | Two-hander | Dress offered → doll speaks ("my name isn't Lily") → "I'm hallucinating" → "Why did you leave her alone?" → his loneliness monologue → "I hate you, everyone hates you" → **"You're a killer, a criminal."** | Shot/reverse-shot between man and doll at equal sizes. Inner conflict made external: the doll is his conscience. Each exchange escalates. |
| 2:33–2:54 | Monologue visualised | 20.7 s: archive papers swirl around him like a storm. | Never a talking head for a monologue — a metaphor image carries it. |
| 3:24–3:54 | Rejection | Bags the doll, throws it into the alley; a rat sniffs it. | Action instead of words. Dialogue drops out (music dip at 3:48). |
| 3:54–4:07 | **Mirror** | His reflection becomes the doll: "Was it really me you wanted to disappear, or the part of you I carry?" | The theme stated *visually*. |
| 4:07–4:40 | All is lost | Empty sofa, the dress. Rooftop edge in a lightning storm: "You're right, Lily. Everyone hates me." | Loudest, most bass-heavy moment (thunder) = lowest emotional point. Midpoint ≈ 50%. |
| 4:37–5:30 | **Ticking clock** | Sees the garbage truck below → runs down stairs, splashes, chases the truck: "I'm sorry, Lily." Digs through bags (POV hands), finds her. | Fastest cutting in the film (1–2.5 s shots). A physical race externalises the moral decision. |
| 5:34–6:26 | Confession & backstory | Sits in the street with the doll. "It was an accident. I didn't have the courage to stop." "My real name is **Bayya**." Doll narrates (30 s hold → flashback): the girl received her as a gift, named her, took her everywhere. | The doll narrates over images → no lip sync needed for the flashback. |
| 6:26–7:05 | Flashback: the accident | Girl at desk, sees a kitten through the rainy window, follows it into the street → headlights → **white flash** → the doll in the rain. "I just want to see her one last time." | The impact is never shown: white-out and aftermath only. |
| 7:05–8:00 | Atonement | Aerial of the boulevard; Ministry of Interior sign; "Are you sure you want to do this?" "I'm tired, Lily." Leaves the doll on the police desk. "Goodbye." "I'm Bayya… but I like the name Lily too." | The protagonist *chooses* the consequence. The two names reconcile. |
| 8:00–8:30 | Epilogue twist | Black → nurse carries the doll → monitor → **the girl is alive**, oxygen mask, the doll laid in her arms. | Hope ending. The object completes a circle: girl → street → him → police → girl. |
| 8:30–9:01 | Credits | Lists every AI tool used. | Transparency for eligibility verification. |

Proportions (excluding credits): setup 17% · confrontation 53% · climax 21% · resolution 9%.

## 2. Editing & rhythm

- 115 shots / ~510 s → **ASL ≈ 4.4 s**.
- Longest holds sit on *narration*, not action: 30.3 s backstory, 22.2 s police station,
  20.7 s monologue, 16.4 s flashback aftermath.
- Fastest cutting: the truck chase (4:30–5:05), many shots 1–2 s.
- Clear beat markers: title card, mirror, rooftop, chase, white flash, black before the epilogue.

## 3. Sound

- **Score runs almost wall-to-wall**: a steady bed at -18 to -25 dB under the dialogue.
  Narrow dynamics, the opposite of "Listen to Meh".
- Meaning comes from the **dips**: 1:27 (title), 3:48 (doll thrown away), 5:33 (before the
  confession), 9:00 end.
- Peak = rooftop thunder (bass-heavy, -14 dB) at the lowest emotional point.
- Voices via ElevenLabs; the doll has a distinct child-like voice; lip-sync only on
  close/medium singles.

## 4. Visual language

- **Claymation / stop-motion look** with photographic light: elongated faces, felt and yarn
  textures, miniature-set realism. Hand-made charm hides AI imperfections and keeps
  consistency across 115 shots.
- Warm tungsten interiors (lamps) vs. cold blue wet streets; storm blue-white for the crisis;
  sterile pale green for the hospital epilogue.
- Recurring hero props: pink dress, bloodstained doll, garbage bag, garbage truck,
  amber beacon, streetlamps.
- Real-place anchors: Tunis medina doors, green tram, Ministry of Interior on the boulevard,
  "FREEDOM" graffiti. Local identity = cultural connection criterion.

## 5. Why it won — mapped to criteria

| Criterion | What earned it |
|---|---|
| Story | Guilt drama built as a mystery with layered reveals (dress → stain → "killer" → "accident" → flashback → confession → alive). |
| Humanitarian values / ethics | Responsibility, confession, redemption, the dignity of a child; it ends in hope, not punishment porn. |
| Cultural connection | Arabic/French versions, a specific Tunisian city, universal emotion. |
| Craft | Consistent stylised world, strong emotional lip-sync performance, metaphor imagery. |
| AI use | Openly credited Google stack; dialogue film achieved with AI voices and lip-sync. |

## 6. Transferable rules (new — beyond "Listen to Meh")

1. **Externalise the inner conflict** into a talking object or second self. A one-human
   two-hander keeps lip-sync to one face and one simple mouth.
2. **Plant the crime in the first image of the title** (the stain). Reveal the truth in layers,
   each one recontextualising the last.
3. **Visualise monologues** with metaphor imagery (swirling archive papers), not talking heads.
4. **Mirror device** to state the theme without stating it.
5. **Ticking clock** (the garbage truck) turns a moral choice into a physical race.
6. **Narration over flashback** = story information without lip sync.
7. **The protagonist must choose the consequence** (walks into the police station).
8. **The object's journey can be the true arc**: return it to its rightful place at the end.
9. Use **white flash / black** for the unshowable impact.
10. **Language versions** (original + dubbed + burned-in subtitles) widen the audience.
11. **Credit the AI tools** and keep a production log — some competitions verify the AI share.
12. Read the sponsor's rules: tool ecosystem and minimum AI percentage can be eligibility gates.
