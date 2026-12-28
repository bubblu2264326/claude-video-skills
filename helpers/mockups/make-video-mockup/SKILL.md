---
name: make-video-mockup
description: Make a short video of a website or web app filmed on a laptop - the real page on the screen, a camera that moves across it, lens blur, hard cuts between shots - as an MP4 for a launch post, a hero loop or a social clip. Use when someone asks for a product video of their site, a video mockup, a "filmed" look instead of a screen recording, a hero loop, or a teaser made from their landing page. For one still picture use make-mockup-studio; for a flat device frame use get-device-frames.
argument-hint: "<the page to film, and where the video will go>"
---

# Make video mockup

Page URLs go in. Out comes a 12-to-30-second video of those pages on a 14-inch laptop, filmed in close: the screen
fills the frame, the camera pushes in, turns, slides and scrolls, and shots are joined by hard cuts. It is silent. It
films pages as captures, so it shows scrolling, camera moves and the page's own videos playing, not clicks or typing. It does
not show phones, hands, desks or the whole laptop; say so when someone asks for those.

Film your person's own product, or pages they have the right to show. Never film a checkout, a sign-in or an account
page. The laptop carries no maker's logo; do not add one, and add no words that claim a partnership.

## 1. Start

You need the page's URL, where the video goes (which decides its size and length) and the one line a viewer must
take away.

This skill uses the laptop, room and lens of `make-mockup-studio`. Copy both folders side by side into a scratch
folder outside their project. Below, `S` is `node make-mockup-studio/shoot.mjs` and `F` is
`node make-video-mockup/film.mjs`. They need Node 18+, Playwright (`npm i -D playwright && npx playwright install
chromium` in the scratch folder, after asking; `CHROME=chrome` uses an installed Chrome) and FFmpeg.

`S setup` makes a one-time 27 MB download: the three.js 3D library (MIT) and a photographed room from Poly Haven
(CC0). Say what it downloads and ask first. Nothing else is fetched later.

| For | Size | Length |
|---|---|---|
| A post on X or LinkedIn, a launch video | `1920x1080` | 15 to 30 s |
| A hero loop on a landing page | `1920x1080` | 12 to 25 s |
| A square or tall post | `1080x1080`, `1080x1350` | 15 to 30 s |

A square or tall frame shows only the middle of the screen's width: plan those shots on things near the centre.

## 2. Capture the pages

`S capture <url> home.png --full` saves the page from top to bottom (up to eight screens) and lists what a camera
can look at: each heading, button and large picture with how far down the page it is, in screens, and how far across.
Add `--dark` for the page's dark version and `--hide "<selector>"` for a cookie banner, a pop-up or a chat bubble.

Look at the capture before going on. Blank bands or empty cards mean the page was caught before it finished: capture
again, and plan no shot on a part that stays blank. Videos on the page are saved beside the capture
and play from their first frame that is not blank in every shot that shows them; the capture says how many it saved. Any video it could not
save shows as its still poster or an empty box.

The homepage usually holds the whole story. Add another page only when it shows something the homepage does not.

## 3. Write the shots

Write the plan as `film.json`, one line per shot, before rendering anything:

```json
{ "size": "1920x1080", "fps": 30, "shots": [
  { "page": "home.png", "move": "text-macro", "seconds": 3.5, "scroll": 0,        "on": [0.5, 0.25] },
  { "page": "home.png", "move": "turn",       "seconds": 4.5, "scroll": [0, 0.7], "on": [0.5, 0.45] },
  { "page": "home.png", "move": "slide",      "seconds": 4.5, "scroll": 1.0,      "on": [0.5, 1.5] },
  { "page": "home.png", "move": "pull-out",   "seconds": 4.5, "scroll": 0,        "on": [0.5, 0.3] }
] }
```

`scroll` is how far down the page the screen is, in screens; `[from, to]` scrolls during the shot. `on` is what the
camera looks at, as the capture listed it: `[across, screens down the page]`. The camera gets as near to it as it can
while the screen still fills the frame. `close` (0.3 very near to 1 the whole screen) sets how near the camera gets:
where a push-in ends, where a pull-out starts, or the distance of a move that holds one. Use it when the move's own
distance crops what the shot is about.

| Move | What the camera does | Use it for |
|---|---|---|
| `text-macro` | very close, drifting along a line of words | the opening line; one detail per section |
| `push-in` | from the whole screen in toward one thing | the promise, a price |
| `pull-out` | the reverse | the last shot, back to the whole page |
| `turn` | swings round the screen, a little closer than full | variety; the page may scroll under it |
| `scroll` | holds the whole screen while the page scrolls one screen | a long section |
| `slide` | travels sideways, close | a row of cards |
| `drift` | barely moves | a breath between bigger moves |
| `rack-focus` | stays still while the focus moves from `on` to `to` | pointing from one thing to another, once a video |

What makes it read as filmed, and not as a slideshow:

- **Open close, not wide.** The first shot is the hook: the headline read across, then cut wide.
- **One idea per shot**, in pairs: a whole section, then one detail in it, or the reverse.
- **Every cut changes distance.** Never two shots with the same move in a row. `side` (`"left"` or `"right"`)
  sets which way the camera turns or travels; left alone, shots alternate.
- **Uneven lengths.** Close shots 3 to 3.5 seconds, wide and travelling shots 4.5 to 5, nothing under 2.5 or over 8.
- **Scroll at reading speed**: less than one screen in three seconds.
- **For a loop**, end on a different distance than the first shot, so the loop point reads as one more cut.

## 4. Check the plan, then render

`F sheet film.json sheet.jpg` renders small first and last frames for every shot in about a second per shot, and flags
anything that looks off. Open `sheet.jpg` and look: is each shot on the thing you meant, can the words be read, does
each shot differ from the one before? Fix `on` and `scroll` from what you see. Show your person the sheet and the shot
list before the full render.

`F render film.json out.mp4` renders every frame at full size and encodes an H.264 MP4, about 1 MB per second of
video. This is slow: about two seconds a frame without a graphics card, so a 20-second video takes about 20 minutes.
It prints its progress. `FILM_GPU=1` uses the machine's graphics card when it has one.

## 5. Check the video itself

`render` also writes `out-check.jpg`: one row per shot with its first, middle and last frame, so each row's last frame
and the next row's first are the two sides of a cut. It says whether the file holds as many frames as the plan.

- **Every page whole**, no blank cards, no banner over the page.
- **Each cut changes distance or angle**, and the words in close shots can be read.
- Then **watch the video at full size as a stranger would**. Anything that reads as a slideshow or as a screen
  recording: change the shots, not the look.

## 6. Hand over

Give the MP4, the shot list, the check sheet, and one line each for: the pages and the date captured, the size, length
and frame rate, what you hid from the pages, and that the laptop, the menu bar and the browser toolbar are drawn
approximations with no maker's marks. The video has no sound; a track your person holds the rights to can be laid
under it with `layered-sound`.
