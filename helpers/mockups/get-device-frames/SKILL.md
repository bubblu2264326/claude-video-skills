---
name: get-device-frames
description: Put a web page or a screenshot inside a clean drawn device - a phone, a tablet, a laptop or a browser window - as a PNG with a transparent background, ready to place in a post, a slide, an OG image or a landing page. Use when someone asks for a device frame, a phone mockup, a "screenshot in a phone", their site in a browser window, or an app screenshot that should not look like a bare rectangle. For a picture that looks photographed, with a room and lens blur, use make-mockup-studio.
argument-hint: "<the page or screenshot, and the device>"
---

# Get device frames

A page URL or screenshot goes in. Out comes that screen inside a flat, front-on device, drawn as vector shapes: a phone,
a tablet, a laptop or a browser window. Nothing outside the device is filled in, so the PNG drops onto any background.
It makes still pictures only, one device per picture, seen from the front.

Frame your person's own product, or a page they have the right to show. The devices carry no maker's logo; do not add
one, and add no words that claim a partnership.

## 1. Start

You need the page's URL or the screenshot, the device, and where the picture goes (which decides its width).

Copy this folder into a scratch folder outside their project. `F` below is `node frame.mjs`; it needs Node 18+ and
Playwright (`npm i -D playwright && npx playwright install chromium` in the scratch folder, after asking;
`CHROME=chrome` uses an installed Chrome instead, and `CHROME_PATH=/path/to/chrome` uses a browser at that path).
Nothing else is downloaded.

## 2. Make the frame

`F <url or picture> out.png --device phone` (or `tablet`, `laptop`, `browser`).

| Option | What it changes |
|---|---|
| `--landscape` | turns the phone or tablet on its side |
| `--dark` | asks the page for its dark version; the browser window's toolbar follows |
| `--case black` | a black device instead of a silver one |
| `--width n` | the PNG's width in pixels (the default is the device at phone or laptop sharpness) |
| `--bg "#f4f3ef"` | a flat colour behind the device, with a margin, instead of a transparent background |
| `--hide "selector"` | hides a cookie banner, a pop-up or a chat bubble before capturing; tell your person what you hid |
| `--viewport 1440x900`, `--domain example.com` | the browser window's size, and the domain it shows for a picture |

**From a URL** it opens the page at the device's own screen size and saves that capture beside the output as
`out-capture.png`. A phone gets the phone version of the page, with a drawn status bar and home bar; a laptop sets
the page under a black camera-notch band, like a full-screen window. `--plain` leaves the phone's drawn bars out.

**From a picture** nothing is added: the picture fills the screen from its top, and the tool says how much it cut off
when the picture is not the screen's shape. A real screenshot taken on the same kind of device fits whole.

The screens, in points: phone 402 × 874, tablet 834 × 1210, laptop 1512 × 982, browser 1440 × 900 unless you set it.

## 3. Check the picture itself

Open the PNG and look:

- **Is the page whole and readable?** Blank cards or faint text mean it was caught mid-animation: run it again. A
  banner over the page: run it again with `--hide`.
- **Is anything important under the phone's camera or cut off at the bottom?**
- **Is the background transparent?** The tool says whether the four corners are; place the PNG on the colour it will
  sit on and look at the device's edge.

## 4. Hand over

Give the PNG, the capture it came from, and one line each for: the page and the date captured, the device and options,
what you hid, and that the device and any status bar or toolbar are drawn approximations with no maker's marks. To set
the framed device into a post or an OG image with words and a logo, make that with `copy-post-style` and use the PNG
as its picture.
