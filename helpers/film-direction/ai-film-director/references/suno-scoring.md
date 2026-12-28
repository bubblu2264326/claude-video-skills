# Suno Scoring — from scenario to a score that sits under picture

Load this file when the score, or any cue in it, will be generated with Suno (Step 11, Mode H,
competition Phase 7). It assumes a sound plan already exists.

- **What a cue is for** (function, `must_not`, bar grid) is owned by
  [sound and dialogue](sound-and-dialogue.md) and [sound plan template](../assets/sound-plan-template.md).
- **This file owns one job:** turning that brief into Suno inputs, then generating, selecting,
  conforming and logging the result.

Suno-specific craft rules here are adapted from the public-domain (CC0-1.0)
[bitwize-music-studio/claude-ai-music-skills](https://github.com/bitwize-music-studio/claude-ai-music-skills)
`suno-engineer` skill. They are cross-checked against community guides. Suno changes fast, so
re-check slider names, limits and model IDs against the live UI or the MCP tool schemas
before a session.

## 0. Gate first — rights, share, disclosure

Check this before any generation. A cue you cannot legally submit is worse than no cue.

1. **Rights.**
   - Generate on a paid plan whose terms grant you commercial ownership of the output. On Suno's
     own site that means Pro or Premier. Free-plan songs are non-commercial.
   - If you ever generate through a third-party API reseller (for example AceDataCloud; not used here), read
     its terms for output ownership and keep a copy in `production/legal/`.
   - When in doubt, regenerate the final cues in your own paid suno.com account and log both.
2. **Tool share.**
   - When a competition demands a minimum share from another tool (for example, ≥ 70% via Seedance,
     counting audio), Suno music sits in the **non-qualifying share**.
   - Budget it in **seconds of programme**, and write that number into the brief.
   - Keep foley and ambience on the qualifying tool's native audio.
   - Withheld-score strategies (Model A) are cheap here, because the score runs for only part of
     the film.
   - If the rules are ambiguous about how audio is measured, ask the organiser in writing before
     you lock the mix.
3. **Disclosure log.** For every take, append to `production/log.md`:
   - tool and model;
   - account or API;
   - the exact style, lyrics-box and exclude text, plus sliders;
   - the task and clip IDs returned;
   - the selected take, and how many seconds of it are in the cut.

   Never strip metadata or watermarks.
4. **No real artists.**
   - No artist names in prompts. v5.5+ rewrites them, and it is a likeness and rights risk anyway.
   - No reference audio you do not own.

## 1. Plan the score before you prompt

### Spot the film

- Use `production/sound-plan.md` and the edit timeline.
- List every cue as `M#` with: in/out timecode, function, the beat it starts on and the beat it
  ends on, and the silence on either side.
- A withheld score names the silences as cues too (`M0 "no cue"`).

### Choose one musical identity for the whole film

- **Fix one key and tempo family, and the core instrumentation.**
  - Write them at the head of every style prompt, so cues can be spliced and cross-faded without
    a key clash.
  - Prefer tempi whose bar length divides the main shot durations: the BPM → cut-length table in
    [sound and dialogue](sound-and-dialogue.md).
- **The theme is an asset.** Generate the main theme **once** as a "theme master", then derive
  variations from it with Cover, Extend or Replace Section. A theme that changes meaning across
  acts has to stay recognisable as the same theme. Separate generations will not do that.
- Treat it like a character in the [continuity bible](continuity-bible.md):
  - give it an ID (`MUS-theme`);
  - give it an invariant sentence (key, tempo, lead instrument, contour);
  - give it states: first statement, fractured, absent, return.

### Pick the generation unit

| Unit | Use when | How |
|---|---|---|
| **One long cue per act** | The music is continuous and must breathe across cuts | Custom mode, section tags shaped to the act's beats, duration ≈ act length + 10 s of handle |
| **Short stingers / beds** | The score is withheld; music arrives only on named beats | One to two sections + `[End]`, 20–60 s each, cut to bar lines in the edit |
| **Theme master + variations** | A leitmotif must recur and transform | Master first; variations by Cover (same melody, new arrangement) or Replace Section |

Never ask Suno to hit a picture event to the frame. It does not see the picture. Generate to the
bar grid with handles, then conform in the edit (§5).

## 2. Translate the brief into Suno inputs

Suno has three text inputs. Each line of the brief goes to exactly one of them.

| Brief key | Suno input | Rule |
|---|---|---|
| `function` + `shape` | **Lyrics box as section tags** (custom mode) | The structure lives here. With no lyrics, the box holds only `[Tags]` |
| `tempo`, key, `instrumentation`, register, production | **Style box** (≤ 1,000 chars) | Order: genre/idiom → tempo + key → lead instrument → supporting instruments → mood → production/space |
| `must_not` | **Exclude Styles** (≤ 1,000 chars) | Bare nouns, 2–4 items: `drums, choir, vocals`. Never write "no drums" — negation is unreliable in the style box |
| length | Section count + optional `duration` | Section count is the main lever; short cue = 1–2 sections + `[End]` |

### Style box rules

- Use 2–3 genre or idiom words at most. Five or more dilutes the prompt.
- Each descriptor must add new information. Collapse synonym piles ("soft, gentle, delicate"),
  and aim for about 10 descriptors.
- State tempo and density explicitly. With duration on Auto, recent models drift slow, sparse and
  long.
- Use emotive production words that Suno honours: "building intensity", "intimate close-miked",
  "distant hall reverb". Avoid vague ones like "ethereal".
- For a film score, always set **Instrumental on**. Also put `instrumental` in the style box and
  `vocals, choir, humming, ooh vocals` in Exclude. Wordless vocals are the most common unwanted
  add.

### Lyrics box (structure only, instrumental)

- Base tags: `[Intro]`, `[Main Theme]`, `[Build]`, `[Break]`, `[Interlude]`, `[Bridge]`,
  `[Outro]`, `[End]`.
- Add 1–2 performance words to a tag, for example `[Intro - single sustained note]`. Keep it to
  ≤ 3 cues per section.
- Bar targets are sometimes honoured: `[Main Theme 8]`.
- `[End]` on its own last line forces termination (≈ 85–90% reliable). Trim the rest in the edit.
- `[Break]` gives about one bar of space. `[Stop]` before a section forces a hard change.
- **Never put parentheses** in the box: Suno sings them.
- If a stuttered or vocal intro appears, replace `[Intro]` with `[Short Instrumental Intro]`.

### Sliders and settings

| Setting | Film-score default | Why |
|---|---|---|
| Model | Newest flagship (check the live UI or `audio-create` schema); a "wild" variant only for exploration passes | Finals on the stable model; cover a wild keeper back onto it |
| Variety / prompt rewrite | **Off** | Anything above Off rewrites your engineered style box |
| Style Influence | 80–100 (classical / orchestral 90–100) | Keeps the instrumentation you asked for |
| Weirdness | 20–35 | Higher drifts genre; raise only for a deliberately strange cue |
| Max / high-quality mode | On for cues > 2:00 | Long cues degrade mid-track otherwise |

Change one slider at a time between takes, and log it.

## 3. Generate — with the Suno MCP

**Registered tool (decided by the user on 29 Nov 2026): the official Suno MCP**
(`https://api.suno.com/mcp`, HTTP), signed in to the user's own **paid Suno Premier** account.
- Why: the user already pays for it, and Premier assigns ownership of the output to the subscriber. That is the
  clearest rights position for a competition entry.
- The AceDataCloud reseller MCP (`https://suno.mcp.acedata.cloud/mcp`) is **not used**: it is a third party with
  pay-per-call billing and less clear output rights.
- **Authorise once:** run `/mcp` in Claude Code → `suno` → authenticate. The user signs in; the agent never types
  credentials.
- **Billing:** generation uses the Premier plan's credits. Check `account-usage` before a session. The money rule
  still applies: ask the user before generating.
- **Downloads** from a paid plan carry Suno's watermark/metadata (`paid_wm`). Keep it; never strip it.
- **Without the MCP:** paste the same three inputs into suno.com by hand. The method is identical.

Tool names below are the official Suno MCP's. Re-check each tool's schema in the session before use.

| Step | Tool | Notes |
|---|---|---|
| Account | `account-me`, `account-usage` | Plan and remaining credits. Do not test auth by generating |
| Theme master / cue | `audio-create` (title, style, lyrics = section tags, instrumental, exclude, sliders) | Custom inputs are the default for scoring; free-text inspiration ignores structure |
| Wait / poll | `audio-wait` | Async. Wait on the returned IDs; never resubmit to check progress |
| Variation of the theme | `audio-covers-create` | Same melody, new arrangement or register: the leitmotif's next state |
| Lengthen to the act | `audio-extensions-create` | At most 2–3 extends per cue before quality drops; continue at a bar line |
| Fix one section | `audio-edit` | Replace a bad bar range without losing the take |
| Stems | `audio-stems-create`, `audio-stems-retrieve` | Split lead / pad / bass to mix under picture; expect bleed and shared reverb |
| Measure | `audio-analysis`, `audio-listen` / `audio-listen-wait` | Objective description of the take to go with the user's listen |
| Timing / MIDI | `audio-lyrics-alignment` (section timing), `audio-midi` | Bar/section map feeds §5 |
| Deliver | `audio-download` (WAV) | WAV for the mix, never MP3. Keep the `paid_wm` file as downloaded |

Generate **2–4 takes per cue** and audition them against the picture, never solo. A cue that is
beautiful on its own often fights the cut.

## 4. Select — the cue QC

Reject a take when any of these happen:

- vocals, hums or choir appear when the brief said instrumental;
- the key or tempo drifts away from the project identity;
- it breaks the `must_not` line (a swell, a hit, a hummable melody, a cadence that should not be
  there);
- a mid-track timbre collapse or a genre reversion (for example, pop drums arriving);
- the ending will not trim cleanly on a bar line;
- the energy contour runs against the beat map, for example rising where the act falls.

Log each rejection with its reason. The reason is what changes the next prompt.

## 5. Conform to picture

- **Lay cues against named beats on the bar grid.** Use the `audio-lyrics-alignment` section timing, or tap the
  tempo. Edit only on bar lines: cutting a fraction off a beat is audible.
- **Use handles.** Start cues 1–2 bars early under room tone, and end with a 2–4 s tail or a
  `[End]` decay. Never butt-cut music on a picture cut unless that hard stop *is* the cue
  (C7 — silence is the loudest cue).
- **Change length without a regeneration.** Remove or repeat whole bars, or loop a stem section.
  Time-stretch by no more than ±3%.
- **Mix under picture.** Place music in the music band relative to the notional dialogue 0
  ([sound and dialogue](sound-and-dialogue.md)). Duck it under the signature sound and spot FX.
  Suno masters arrive hot (around −9 to −7 LUFS), so reduce gain and do not limit twice.
  Anchor the whole programme once at delivery.

## 6. Worked example — *NO OTHER* (wordless fable, withheld score)

Score concept from the brief: **one note → many → one**. It disappears at the flame's death and
returns as a single warm tone at the pivot. This uses the theme-master method.

- **Identity:**
  - D major / D Dorian family, 66 BPM (bar = 3.64 s);
  - celesta and felt piano lead, string quartet, glass harmonica pad;
  - intimate stop-motion chamber score.
- **Share budget:**
  - score in about 2:40 of a 5:40 film;
  - everything else on Seedance native audio.

**M1 theme master: "One Flame"** — the source of every later cue.

```text
STYLE:   intimate chamber film score, instrumental, 66 BPM, D major, solo felt piano and celesta
         carrying a simple five-note theme, sustained single violin note opening, string quartet
         entering one voice at a time, warm close-miked, small wooden room, building intensity
         gently then settling
LYRICS:  [Intro - single sustained violin note]
         [Main Theme - celesta alone]
         [Build - quartet enters voice by voice]
         [Main Theme - full, warm]
         [Outro - back to one note]
         [End]
EXCLUDE: vocals, choir, drums, synth bass
SETTINGS: instrumental on, variety off, style influence 90, weirdness 25, duration ~120
```

Derived states. Each one is logged with its parent clip ID.

| Cue | Act / beat | Method | Change |
|---|---|---|---|
| M2 "Ego" | II, the glass | `audio-edit` (replace section) on M1's build | One voice isolates; the others thin out ("one note separates") |
| M0 | III, flame out → failed strike | none | **Score absent** from the extinguish to the end of Act III. The strike is the loudest sound |
| M3 "Warm Tone" | IV, the 15 s face hold | Extract one sustained note from M1's stems | Born from silence. No melody until the recognition, then 3 bars of the theme, faint |
| M4 "No Other" | V, the walk → aerial | `audio-covers-create` of M1, fuller arrangement | All voices converge on the opening note; `[End]` lands on cut to black |
| Final | black | none | Silence, then one Seedance strike sound |

## 7. Handoff checklist

- [ ] Rights tier confirmed and saved; reseller terms saved if an API was used.
- [ ] Every selected cue is a WAV, named `PROJ_M#_vNN_mus.wav`, with stems kept.
- [ ] One key / tempo family across cues; the theme is derived from one master.
- [ ] Every take is logged with prompt text, settings, IDs and seconds used, plus the total
      non-qualifying-tool seconds.
- [ ] Instrumental verified on every cue: no stray vocals or hums.
- [ ] Cues are cut on bar lines with handles; no music is hard-cut on a picture cut except by
      design.
- [ ] The music sits under the signature sound; the programme loudness is set once, at delivery.
