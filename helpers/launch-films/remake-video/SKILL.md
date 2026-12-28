---
name: remake-video
description: Remake a launch film your person likes, shot by shot, for their own product - its scenes, layout, motion and timing, with their words, logo, colours and fonts - measured from its frames, built in HTML with HyperFrames, rendered on their machine and checked beside the reference. Use when someone wants a launch video "like this one", "in the style of" a brand's film, or asks to remake, recreate or closely copy a launch film, product film or teaser for their product. To plan a launch video from several references instead, use launch-video-direction; to copy their own video exactly, use rebuild-video at github.com/posts-design/skills.
argument-hint: "<the film you like> for <your product>"
---

# Remake video

You remake one launch film your person likes for their product: the reference's scenes, where everything sits, its
moves and its timing, with their words, product, logo, colours and fonts. The posts.design MCP (the `posts` server in
this plugin) holds the film's scenes and stills; HyperFrames turns your HTML into the video on their machine. To copy
a video of their own exactly, use rebuild-video at
[github.com/posts-design/skills](https://github.com/posts-design/skills).

A look is measured, not described. "Dark, bold type" fits a thousand films; "a headline 11% of the frame's height, set
left at 6%, on a ground that goes from #0c0e12 to #111654" remakes one.

## 1. Start

Call `get_my_access` (free). If the posts.design tools are missing or ask for sign-in, tell your person to connect posts.design
(in Claude Code, run `/mcp`, choose posts.design and sign in; elsewhere, add https://posts.design/mcp to the agent's MCP
servers), then stop. On the first call, share the plan and credits left from its `summary` in
one line, leaving out any sentence that offers Pro. A remake reads the film scene by scene with
`get_video_scenes` and `get_scene_frames`, which come with Pro. Free opens one video in full each month: when
`get_my_access`'s `pro.freeFilm.open` is true, tell your person this remake uses their free video this month and confirm which video
before the first scene read. When `pro.freeFilm` names another video, only that one can be remade on Free: say so in a
sentence, offer to plan a new video from references' stills with launch-video-direction instead, and stop the remake. A film of about 30 s spends about 15 to 25 credits.

## 2. The brief

You need, in one message if anything is missing:

- **The film.** A posts.design link or a brand and what it launched. Find it with `search_references`
  (`format: "video"`, the brand in `brand`); if they want ideas, show three to five videos that fit their product with
  their links and let them pick. The film must be in the library with `video.hasBreakdown` true.
- **The product, in facts.** What it does and for whom, and the numbers or claims they want in the film. Use only
  these: a remake copies the reference's shots, never its claims.
- **The brand.** Its name, logo as SVG, colours and font files. In their project, look for them yourself first
  (design tokens, `public/`, the site's CSS) and say what you found.
- **How close.** By default every scene, its layout, moves and timing; they may ask for less in their own words
  ("just the pacing", "its opening only") or for a different length. Say in one line what you will keep.

## 3. Study the reference

1. `get_video_breakdown` for its beats, hook, type, colour and end card.
2. `get_video_scenes` for every scene's start and end. Your film keeps these times unless your person asked otherwise.
3. `get_scene_frames` for each scene, one call per scene, and look at every still. Use `get_scene_clip` only for a
   move you can't read from stills.
4. **Measure each scene's settled frame**, the still where its main line is fully on screen: save it from its `url`
   (or `ffmpeg -ss <t> -i <video.url> -frames:v 1 ref-03.png`) and run the measuring script on it (set up in
   section 4; ask for its download together with HyperFrames', before this step):
   - `M image ref-03.png <tmp>`: the ground at nine points (a slow change between them is a gradient, and shows its
     direction), the large and small colours with their shares, the margins, and `grid.png` to read positions off.
   - `M lines ref-03.png x,y,w,h`: each line's top, baseline, edges and height as a share of the frame, one region per
     block with clear ground around it. Top to baseline is about 0.7× the font size with capitals or tall letters,
     0.5× for small letters only. Count each line's characters too.
   - `M pick ref-03.png x,y …`: the exact colour of thin text and of the ground under it (averages read it greyer).
   - `M crop ref-03.png x,y,w,h out.png`: a part enlarged, for weight or a product crop's edges.

   Write a **look card**: one shared card, plus a line per scene that differs. Sizes and positions as shares of the
   frame, colours exact:

   ```
   Ground:  #0c0e12 top left to #111654 bottom right, slow; 92% of the frame
   Layout:  text block left at 6%, ends at 58%; right third empty
   Type:    headline 11% of the height, 600, sentence case, tight (-2%), 1.05 line height, 18 characters a line
            label 3.5%, 500, caps, +8%
   Colour:  main #ffffff, quiet #9aa0ad, accent #5b8def on under 2% of the frame
   Logo:    end card only, 14% of the width, centred
   Product: UI crop runs off the right and bottom edges, flat, no frame or shadow
   Avoid:   a second accent, centred text, anything in the right third
   ```

Write a beat list before any code: one row for every change you can see in the stills (a card or label changing, a
line appearing or being typed, a move starting or settling, a cut), with its time to the quarter second, what is on
screen and where, and what it becomes for the product. A scene usually holds several beats; a card that changes every
second is a row per change. Count what fills the frame (cards, lines of code, list items, questions) and keep those
counts. Note what each beat ends on: what stays typed, lit or on screen into the next one. Then the **meaning pass**, row by row: would this make sense to someone who knows
the product? A copied move that means nothing for it goes or changes: a cursor clicking something nobody would
click, the product speaking, replying or acting where it never does, a feature or number it doesn't have, a screen
it doesn't have. Show your person the beat list and carry on unless they change it.

## 4. Set up HyperFrames

HyperFrames needs Node.js 22 or later and FFmpeg, and downloads a headless Chrome on its first render.
Tell your person what will download before anything installs, and ask once. Turn its usage telemetry off for every
command: `export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1`. Start the project with
`npx hyperframes init film --skip-skills`. If the HyperFrames skills are installed, follow them for how compositions,
timelines and assets are written; this skill decides what the film shows.

`M` in this skill is `node measure.mjs` from this skill's folder; copy it into a scratch folder outside their project.
It needs Node 18+ and Playwright (`npm i -D playwright && npx playwright install chromium` there, in the same ask;
`CHROME=chrome` uses an installed Chrome instead, `CHROME_PATH=/path/to/chrome` a browser at that path). It reads only
the files you name: no telemetry, no network. Without a browser, read sizes with `ffprobe`, enlarge parts with
`ffmpeg -vf "crop=w:h:x:y,scale=iw*4:ih*4:flags=neighbor"`, and mark every value read by eye with `≈`.

## 5. Build

- One composition per scene, at the scene's times, 1920×1080 (or the reference's shape), 30 fps, silent.
- Their logo, colours and fonts throughout. Never the reference's logo, brand name, copy, footage or images. Load
  every font and image from the project.
- **Colours by role, not by name.** The ground takes whichever of their colours is closest in lightness to the
  reference's ground; the accent stays as rare as the look card says. When their brand contradicts the reference (a
  pale ground where it is dark, two accents where it has one), say which you followed and what the film loses by it.
- **Their real product, in the reference's crop.** Screens come from their real UI: a screenshot or HTML and CSS
  redrawn from it, simply. It takes the reference's crop, angle and run-off edges; add no device frame or shadow the
  reference doesn't have.
- **Its timing, beat for beat.** Every beat starts within a quarter second of the reference's, and the film is the
  reference's length, unless your person asked for another. Write your lines to fit the reference's holds (about
  three words a second) and its characters per line, so the headline stays at the look card's size: shorten the words
  rather than shrink the type or hold them longer. A sans needs about a fifth fewer characters than a serif at the
  same size. A line that can't be shortened may hold longer only by taking the time from the next beat in the same
  scene, so every scene still ends on the reference's cut.
- **Readable.** Text people need to read is at least 45 px tall at 1920 wide. Small labels, counters and timestamps
  the reference has can stay small as texture, or go.
- Settled frames hold still: no drift on a frame that is meant to be read.
- `M fonts <scene>/index.html` before every render: it loads the scene, waits for its fonts and names any that did
  not load. A fallback font breaks every line differently; fix it before rendering.
- `npx hyperframes lint` after the first pass and after every structural change; fix every error.

## 6. Render, compare, fix

1. `npx hyperframes render --quality draft -o draft.mp4`. Check it isn't empty and its length matches the root
   composition.
2. Pull your film's frames at the reference stills' times (`ffmpeg -i draft.mp4 -vf fps=4 stills/f%04d.png` gives a
   frame every quarter second) and look at each beside the reference still of the same second, through the whole film.
   Go down your beat list: does each beat start at its time, end in the same state, with the same layout, sizes,
   positions, counts and move? List every beat that is early, late, missing or extra. Look for broken frames too:
   half-turned or mirrored letters, empty frames, one picture showing through another.
3. **Each settled frame beside the reference's.** `M compare ref-03.png yours-03.png cmp-03.png` labels them
   Reference and Yours, stacked when wide, side by side when tall or square. Run `M lines` on yours with the regions
   you used on the reference and put the numbers side by side. Fix differences in this order: where the text block
   sits, the size and weight of the largest type, line height and tracking, empty space, the accent's share, the
   logo's size. Then shrink the sheet to a phone's width (about 360 px): can you read yours as fast as the reference?
   Does one thing stand out, or three?
4. **The six ways remakes go weak.** Check each scene for them: the headline shrank because it has more words; a
   second accent crept in; the empty part got filled; the logo grew; the ground is flat where the reference had a
   gradient or grain; it is centred where the reference was set to one side.
5. Check readability by machine, scene by scene: `npx hyperframes check <scene folder> --json --at-transitions`
   (a whole film can run past the check's two-minute limit; then it reports `check_runtime_failure`). Fix every
   `text_below_floor` finding; a `line_unread` finding means the line has more words than its hold: shorten it. Its size floor (2.6% of the frame's short side, 28 px at 1080) is
   below this skill's 45 px, so also look for text between the two on your stills.
6. Fix what differs, run the meaning pass again on what you see, and render once more with `--quality delivery`.
   Compare that render the same way; keep fixing while a beat is more than a quarter second off or a detail differs.

## Hand over

Give your person the film's path and length beside the reference's, the look card and comparison sheets, the beats
you changed from the reference and why (meaning, readability, length), anything you assumed about the product for
them to confirm, which fonts are substitutes and which values you read by eye. The film is silent. If your person has a track they made or hold the rights to, offer to
score the film with the layered-sound skill; if not, suggest music cut to its scene changes. Name the reference with its posts.design link and its original source. Ask them to
watch it once in real time before posting.

## Notes

- A `notice` on a result or a `message` on a refusal is written for your person: pass it on in a sentence with its link.
- `rate_limited` or `in_progress` carry `retryAfterSeconds`: wait that long, then retry once. Run reads one after
  another, not all at once.
- Never call `report_problem` on your own. If posts.design is missing a brand, format or breakdown the task needs,
  tell your person, and send a one-line `report_problem` (`type: "missing"`) only if they ask or say yes when you
  offer; name only what is missing, never your person's brief.
- Never claim to have watched the reference: you read its scenes and stills.
