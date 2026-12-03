# story.json format

The `//` comments below explain each field. A real story.json is plain JSON with no comments.
A complete working example: `engine/selftest/story.json`.

```json
{
  "name": "field-tracker-demo",              // used for output file names
  "title": "BA Tracker",                   // intro card
  "subtitle": "One sale, from the shop counter to the dashboard",
  "brand": { "preset": "aidapt" },         // or "neutral", or override: accent, bg, bg2, text, muted, font, logo ("assets/logo.png")
  "watermark": "Demo data",                // small label bottom left, "" for none
  "voice": "clone",                        // "none" = captions only, timing estimated at 150 words a minute
  "captions": true,
  "music": "calm",                         // "calm" | "focus" (generated beds) | "assets/track.mp3" | "none". Ducked under the voice
  "musicVolume": 0.22, "musicDuck": 0.07,  // optional fine tuning
  "sfx": "few",                            // "none" | "few" | "lots"
  "drawStyle": "sketch",                   // "sketch" (hand drawn) | "clean" (perfect shapes); each draw can override
  "pen": "marker",                         // pen on whiteboards: "marker" | "pencil" | "none". On the app screen only where draw.pen is true
  "maxSpeed": 1.6, "maxZoom": 1.9,
  "speak": { "BA": "B A", "Acmeco": "Ack me co" },  // respellings for the voice only; captions keep the real word
  "app": {
    "url": "https://staging.example.com",  // base for every "go"
    "profile": "tracker-console",             // saved login (login.mjs). null = fresh browser, no login
    "viewport": [1280, 720],               // 16:9 desktop. A phone app: [390, 844] (framed on the backdrop)
    "allowHosts": [],                       // extra hosts the app may redirect to
    "timeoutMs": 15000
  },
  "scenes": [ ... ],
  "outroTitle": "Thank you", "outroSub": "Looking forward to your feedback",
  "intro": true, "outro": true,
  "chapterCards": false,                   // default: chapters show as a label over the running video, no pause. true = full-screen cards
  "tagPosition": "top-left"                // where that label sits: top-left, top-right, bottom-left (pick the corner the app leaves empty)
}
```

## A scene

```json
{
  "id": "s3-mary-review",                  // letters, digits, - and _. Clip = raw/<id>.mp4
  "chapter": "Mary checks it",             // optional: starts a module. Shown as "Part 2 of 4" label over the video, large for ~4 s, then a corner chip
  "say": ["Remember the receipts the A I was not sure about?", "They land here, in Mary's review queue."],
  "steps": [
    { "go": "/console/review" },           // first go happens off camera, so the clip opens on a loaded page
    { "waitFor": "text=Review queue" },
    { "click": "text=Sam Okoro", "zoom": true, "note": "Claimed 520, receipt says 400" },
    { "scroll": 400 },
    { "hover": "role=button[name='Approve']", "wait": 1500 }
  ]
}
```

Keep every scene independent: start it with a `go`, so one scene can be re-recorded with `--only`.

## Steps

| Step | Does | Options |
|---|---|---|
| `{ "go": "/path" }` | Open a page (relative to app.url) | `until`: load, domcontentloaded, networkidle (default) |
| `{ "click": sel }` | Glide the cursor, ripple, click | |
| `{ "hover": sel }` | Glide and rest on an element | |
| `{ "type": sel, "text": "..." }` | Click a field and type | `delay` ms per key, `clear: false` |
| `{ "typeEnv": sel, "env": "APP_PIN" }` | Type a value from `<project>/.env` (test accounts only) | |
| `{ "press": "Enter" }` | Key press | |
| `{ "scroll": 500 }` | Smooth scroll by pixels | `ms` |
| `{ "scrollTo": sel }` | Smooth scroll an element near the top | `offset` |
| `{ "waitFor": sel }` | Wait until visible (logs its box) | `timeoutMs` |
| `{ "wait": 1500 }` | Pause on screen | |
| `{ "start": true, ... }` | Marks where filming starts; earlier steps are off camera | |

| `{ "mark": sel, "draw": ... }` | Draw over an element without touching it (no cursor move) | |

Every step also takes: `label` (name in logs), `wait`/`after` (ms to stay after it, default 600), `ms`
(cursor travel time), `zoom` (`true` or a scale like `1.6`), `note` (short label in a sketched box),
`draw` (below).

## Drawing on the screen

`"draw": "circle"` or a full object on any step that targets an element:

```json
{ "click": "text=Sam Okoro", "draw": { "shape": "circle", "label": "over-claimed", "atWord": "Sam", "style": "sketch", "hold": 3 } }
{ "mark": "text=Need review", "draw": { "shape": "arrow", "to": "text=Approve", "label": "then here" } }
```

| shape | What it draws |
|---|---|
| `circle` | Loose oval around the element, overshooting its start like a hand |
| `box` | Rectangle around it (sketchy or rounded) |
| `underline` | Line under it |
| `arrow` | Curved arrow to the element from its side; with `to`: from this element to another one |
| `highlight` | Translucent highlighter stroke across it (yellow unless `color`) |
| `check` / `cross` | Tick or cross beside it |
| `spotlight` | Dims everything else |

Options: `pen` (`true` = show the pen drawing this one; keep it for 1 to 3 key moments per video),
`label` (handwritten, 2 to 4 words), `atWord` (start when this word of the scene's narration is
spoken; otherwise at the step), `style` (`sketch` / `clean`), `color` (default brand accent), `hold`
(seconds on screen, default 3). Drawings are part of the video layer, so they follow zooms.

Selectors are Playwright selectors: `text=Save sale`, `role=button[name='Save']`, `#id`, `.class`,
`[data-testid=x]`. Prefer visible text or role; they survive redesigns.

How many zooms: 1 or 2 per scene, on the element the narration is talking about. Notes: 2 to 5 words.

## A scene from existing footage

```json
{
  "id": "s5-placements",
  "say": ["She clicks a shop and the system suggests who should take it."],
  "clip": {
    "file": "C:/Users/me/Downloads/old-walkthrough.webm",
    "in": 854.0, "out": 892.5,
    "zooms": [{ "t": 6.2, "box": [1210, 380, 260, 90], "note": "Adds 8.5 km", "scale": 1.6 }]
  }
}
```
`in`/`out` are seconds in the source, `zooms[].t` is seconds after `in`, and `box` is
`[x, y, width, height]` in the source video's pixels. A contact sheet helps find them:
`ffmpeg -ss <in> -to <out> -i <file> -vf fps=1,scale=480:-2,tile=6x4 sheet.jpg`.

## A whiteboard scene (explain by drawing)

```json
{
  "id": "s4-warehouse",
  "chapter": "How stock moves",
  "say": ["Goods arrive at receiving, get put away in a bin, and are picked when an order comes in."],
  "board": {
    "title": "Stock flow",
    "paper": "light",
    "items": [
      { "node": "rcv", "label": "Receiving", "x": 0.18, "y": 0.5, "atWord": "receiving" },
      { "node": "bin", "label": "Bin A-12", "x": 0.5, "y": 0.5, "shape": "pill", "atWord": "put away" },
      { "arrow": ["rcv", "bin"], "label": "scan" },
      { "node": "pick", "label": "Picking", "x": 0.82, "y": 0.5, "shape": "circle", "atWord": "picked" },
      { "arrow": ["bin", "pick"] },
      { "circle": "bin", "atWord": "bin" },
      { "text": "every move is scanned", "x": 0.36, "y": 0.8 }
    ]
  }
}
```
Items are drawn strictly one after another (each waits for the previous one to finish), with one pen
on the tip:
- `node`: box, `circle` or `pill`. `x`, `y` are 0 to 1 across the frame (centre). Default 440 x 180 px.
- `arrow`: between two nodes, always after both are drawn.
- `circle`: around a node (ember colour), to point at it.
- `text`: handwriting written left to right, the pen riding the line. `size` default 70.
- `image`: a picture (`assets/icon.png`, a logo, a screenshot, a photo) sketched in as line art row by
  row, then coloured in. `w` is its width as 0 to 1 of the frame. Takes ~4 s. White or plain
  backgrounds work best. This is the free b-roll method: any picture becomes a drawing.

Layout: keep everything between `y` 0.18 and 0.78, so the title (top left) and captions (bottom) stay
clear. 3 to 6 items per board; one board per idea. Without `atWord`, items are spread evenly over the
narration. A board needs about 1.3 s of narration per item; the timeline warns when it is too short.
`paper`: `light` (dotted paper) or `dark` (brand background). `style`: `sketch` or `clean`.

## A scene with no footage

Give it `say` and no `steps` or `clip`, plus `"card": "Text on screen"`: it renders as a text card
(problem statements, business value, closing).
