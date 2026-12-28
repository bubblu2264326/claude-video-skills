---
name: make-mockup-studio
description: Make a photo of a website or web app on a laptop - the real page on the screen, a real room behind it, the blur a camera lens gives - as a PNG at the size a post, OG image or hero needs. Use when someone asks for a product photo, a device mockup, a "photo of our site on a laptop", a launch or hero image that should look photographed rather than a flat screenshot, or a close-up of their headline on a screen.
argument-hint: "<the page to photograph, and where the picture will go>"
---

# Make mockup studio

A page URL goes in. Out comes a picture of that page on a 14-inch laptop that reads as a photograph: the screen
sharp where the headline is and soft toward the edges, a blurred room behind it, a little grain. It makes two shots,
both filled by the screen: **straight-on** (the readable default) and **low-close-up** (from below and the side, for
drama). It does not make phones, hands, desks or the whole laptop; say so when someone asks for those.

Photograph your person's own product, or a page they have the right to show. The laptop carries no maker's logo; do
not add one, and add no words that claim a partnership.

## 1. Start

You need the page's URL, where the picture goes (which decides the size, section 4) and the one thing a viewer
must be able to read in it, usually the headline.

Copy this folder into a scratch folder outside their project. `S` below is `node shoot.mjs`; it needs Node 18+ and
Playwright (`npm i -D playwright && npx playwright install chromium` in the scratch folder, after asking;
`CHROME=chrome` uses an installed Chrome instead, and `CHROME_PATH=/path/to/chrome` uses a browser at that path).

`S setup` makes a one-time 27 MB download into `assets/`: the three.js 3D library (MIT) and a photographed room from Poly Haven
(CC0). Say what it downloads and ask first. Nothing else is fetched later, and no graphics card is needed.

## 2. Capture the page

`S capture <url> capture.png` opens the page at 14-inch laptop size, at double sharpness, waits for fonts
and images, and saves it. Add `--dark` when the page has a dark version and that is the one to show. It prints the
headline it found and where, and names anything that covers part of the page.

Look at `capture.png` before going on. The photo can only be as good as this picture:

- A cookie banner, a sign-up pop-up or a chat bubble: capture again with `--hide "<selector>"`, and tell your person
  what you hid.
- Blank cards or faint text: the page was caught mid-animation. Capture again; if it stays blank, say which part.
- The wrong headline, or none: note where the words to keep sharp are and pass that point to `--focus` below.

## 3. Photograph it

`S photo capture.png photo.png` makes the straight-on shot; add `--shot low-close-up` for the other. Each takes about
ten seconds and prints what it made: how much of the frame the screen fills, how blurred the room is, and how soft the
two ends of the headline came out. It warns when one of these is off and names the option that fixes it:

| Option | What it changes |
|---|---|
| `--focus x,y` | the point kept sharpest, as shares of the screen from its top left (the headline's middle by default) |
| `--aim x,y` | the point of the screen at the centre of the picture |
| `--distance n` | how far the camera is, in screen heights (1.6 straight-on, 1.3 close-up); lower is closer |
| `--f n` | the lens opening (2.8 by default); higher keeps more of the screen sharp, lower blurs more |

The screen's top strip holds a plain menu bar and a browser toolbar with the page's own domain. Both are drawn, not
taken from a real system: never present the picture as a screenshot of a real desktop.

## 4. Size

`--size WxH` sets the output size. The default, 3000×2000, suits a hero or a press picture.

| For | Size |
|---|---|
| OG image (link preview) | 1200×630; make it at `2400x1260` and scale down |
| X or LinkedIn post, wide | 1600×900 |
| Instagram or LinkedIn post, tall | 1080×1350 |
| Square post | 1080×1080 |

A frame wider than 3:2 keeps the screen's full width and loses some of its top and bottom; a taller one crops its
sides. After changing the size, check that the headline is still whole.

## 5. Check the picture itself

Open the PNG at full size and look, as a stranger would:

- **Can you read the headline and tell what the product is?** If the ends of the headline are soft, raise `--f`; if
  the wrong part is sharp, move `--focus`.
- **Is the whole headline in the frame**, with the page's own logo or name somewhere in view?
- **Is the screen the brightest thing?** A dark page shot from the side picks up a grey veil from the room; use
  straight-on for dark pages.
- **Does anything read as drawn?** The glass is perfectly clean and the menu bar is plain. At post size neither shows;
  a print or a full-screen hero deserves a closer look before it goes out.

## 6. Hand over

Give the PNG, the capture it came from, and one line each for: the page and the date captured, the shot and any
options changed, what you hid from the page, and that the menu bar, the toolbar and the laptop are drawn
approximations with no maker's marks. To put words or a logo beside the photo, make that as its own image with
`copy-post-style` and use the photo as its picture.
