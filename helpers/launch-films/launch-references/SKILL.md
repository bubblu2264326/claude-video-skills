---
name: launch-references
description: Find the closest real launch posts for a product on posts.design and turn them into a direction for the person's own post. Use when someone is planning a launch, announcement, feature or funding post (an image, carousel, video, OG image or X header) and wants examples, references, inspiration or a direction. For a beat-by-beat plan of a video, use launch-video-direction.
argument-hint: "<your product and what's launching>"
---

# Launch references

You find real launch posts that fit your person's product and turn them into a direction for their post. The
posts.design MCP (the `posts` server in this plugin) holds the library; every result carries its source.

## 1. Start

Call `get_my_access` (free). If the posts.design tools are not connected or ask for sign-in, tell your person to connect posts.design and sign in with a free account
(in Claude, in the plugin's connectors; in Claude Code, run `/mcp` and choose posts.design), then ask whether to connect first or carry on
without posts.design references; if they carry on, say the work isn't grounded in the library. On the first call of the conversation, share
the plan and credits left in one line.
A search page or an opened reference costs one credit; this skill spends about six. This skill works in full on a free account.

You need the product (what it is, who it's for) and what is launching. Take the format from what they say ("a launch
video", "a carousel"). If something is missing, ask in one message; if they'd rather you go ahead, say in one line what
you assumed.

## 2. Search

Call `search_references` with `limit: 5`, the topic in `query` and up to two more phrasings of that topic in
`alsoQueries` (one credit for all three). Keep the person's constraints in every search.
- Set `brand` for posts by a named brand. An empty `query` is fine when the filters cover the request.
- Use `format` for video, gif or carousel. For two formats put one in each phrasing and check the returned `format`.
- Use `category` for new features (`custom-feature`), updates (`feature-update`), product launches (`announcement`)
  or funding (`funding`). Add `tone`, `shape` or `style` where requested.
- `collection: "og-images"` for a link preview, `collection: "headers"` for a profile banner, `sort: "recent"` for
  what's current.

Prioritize the person's own earlier posts. Attribute a post to a brand only when `brand.name` matches and
`postedBy.officialForBrand` is true. Keep other accounts (false) and unknown authorship (missing) separate.
If an inferred category finds nothing, retry once without it, keeping the brand, topic and other filters.
Check every result against the request, especially looser matches marked in `matched`. Say when none fit.

## 3. Pick and look

Pick up to five results that fit the product and format, varying treatments and, when welcome, brands. Search
results already carry the caption, `captionFacts`, palette, classification and often a description; open one or two of
the strongest with `get_reference` (one credit each) when you need their stills or on-image text
(`description.visibleText`, when there is one). A missing description alone isn't a reason to open one: look at its
image instead.

Base what you say on what you have seen. References give images as links: if your tools can show images, download the
preview, or for a video its `video.posterUrl` and one or two stills from the first seconds (`video.frames` in
`get_reference`), and look at them; a video's poster and `previewUrl` can be frames from mid-film, and its first still
can be blank, so take the first that shows something. If they can't, work from the description, `visibleText`, palette
and classification, and say you haven't seen the images. When `classification.colours` is empty, the sampled `palette`
gives the colours; type can only come from looking. Dates are `sourcePublishedAt`.

## 4. Direction

Give your person:

- **What the closest posts share:** format, hook (the first line or first second), visual style, colour, type, copy
  length. Use `captionFacts` for copy, not guesses.
- **Why the strongest one works,** in two or three sentences, tied to what is on screen. View counts were captured on
  different days and accounts differ in size, so don't rank posts by views.
- **A direction for their post:** the format, the look, and a drafted first line and on-image text written for their
  product (marked as drafts), with the copy length to aim for. Make it theirs; say which ideas come from which
  reference, and what would read as copying.

Cite every reference with its posts.design link and its original source. For a launch video, offer the
launch-video-direction skill next: it turns this into beats and timings.

## Notes

- When a tool refuses a request (a credit limit, a rate limit, a plan limit, sign-in), explain the reason plainly to your person.
  `get_my_access`'s `reconnect` matters only when they want to save references.
- `rate_limited` or `in_progress` carry `retryAfterSeconds`: wait that long, then retry once. Run reads one after
  another, not all at once.
- Never call `report_problem` on your own. If posts.design is missing a brand, format or breakdown the task needs,
  tell your person, and send a one-line `report_problem` (`type: "missing"`) only if they ask or say yes when you
  offer; name only what is missing, never your person's brief.
