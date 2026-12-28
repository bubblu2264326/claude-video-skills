# Remake video

<p>
  <img src="examples/sunray.gif" width="49%" alt="A 16:9 remake for posts.design: a chat with an agent that answers with three dark launch films">
  <img src="examples/opendesign.gif" width="49%" alt="A 16:9 remake for posts.design: “Not just one style. Any colour. Any brand.”">
</p>
<p>
  <img src="examples/gta-vi.gif" width="32%" alt="A square remake for posts.design: a grid of launch films filling in around the posts.design mark">
</p>

Three remakes we made for posts.design.

Find a launch video you like in the [posts.design](https://posts.design) gallery and remake it for your product. Your
agent in Claude Code remakes it shot by shot: the same layout, moves and timing, measured from its frames, with your
words, product, logo, colours and fonts. The video renders on your machine.

## Start

You need [Claude Code](https://claude.com/product/claude-code) and a [posts.design](https://posts.design/signup) account:
[Pro](https://posts.design/pricing), or your free video (a free account opens one video in full each month).

```text
/plugin marketplace add posts-design/mcp
/plugin install posts-design@posts-design
```

Then run `/mcp`, choose posts.design and sign in, and ask:

```text
Remake [posts.design video link] for [your product]
```

No video in mind? Ask for launch videos that fit your product, and pick one.

## What happens

1. Your agent reads the video’s scenes and stills from posts.design and writes a beat list: what is on screen in each
   moment, and what it becomes for your product.
2. It measures each scene’s main frame and writes a look card: the ground’s colours, where the text sits, how large
   the type is, how rare the accent is.
3. It builds the video in HTML with [HyperFrames](https://github.com/heygen-com/hyperframes) in your brand, using only
   the facts you give it. It never uses the original’s logo, copy or footage.
4. It renders the video and puts each scene’s frame beside the original’s on one sheet, then fixes what’s off, starting
   with where the text sits and how large the type is.
5. You get the video, its length beside the original’s, the look card and sheets, and what it changed and why.

The video is silent; add music cut to its scene changes. A 30-second video uses about 15 to 25 posts.design credits.

## Needs on your machine

Node.js 22 or later and FFmpeg. HyperFrames downloads a headless Chrome on its first render, and the measuring script
uses Playwright with Chromium (or the Chrome you have). Your agent tells you what it will install and asks first.

The skill itself is [SKILL.md](SKILL.md).
