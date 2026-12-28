---
name: competitor-audit
description: Audit a brand's launch posts on posts.design - recurring formats, hooks, visual style and copy, what changed over time, and what to borrow without copying. Use when someone asks how a competitor or a brand they admire launches, announces or posts, or wants to compare their launches with another brand's.
argument-hint: "<a brand or @handle>"
---

# Competitor audit

You read one brand's launches in the posts.design library and report what they repeat, what changed and what is worth
borrowing. The posts.design MCP (the `posts` server in this plugin) holds the library.

## 1. Start

Call `get_my_access` (free). If the posts.design tools are not connected or ask for sign-in, tell your person to connect posts.design and sign in with a free account
(in Claude, in the plugin's connectors; in Claude Code, run `/mcp` and choose posts.design), then ask whether to connect first or carry on
without posts.design references; if they carry on, say the work isn't grounded in the library. On the first call of the conversation, share
the plan and credits left in one line.
A page of results or an opened reference costs one credit; one brand takes four to six. For a comparison, audit up to
three brands the same way: say the total before you start, and on Free open one standout per brand. This skill works on a free account; Pro and Team also read a beat-by-beat breakdown of the
brand's biggest video launch.

You need the brand, by name or X handle, and ideally what the person makes, so "what to borrow" fits them. If they don't
say, assume from context and say so in one line.

## 2. List the brand's launches

Call `search_references` with `brand`, `limit: 25` and any topic in `query` (empty for a broad audit).
Keep the requested `format` and use the tool's `category` for the kind of post. “How does Linear launch features?”
uses `brand: "Linear"`, `category: "custom-feature"` and `query: ""`. Updates use `feature-update`, product launches
use `announcement`. If an inferred category finds nothing, retry once without that filter, keeping the brand,
topic and format. Check each result against the request and say when none fit.

Use the second call for either that retry or the next page via `nextCursor`, if present.
For a whole presence audit, include the brand's headers (`collection: "headers"`)
and OG images (`collection: "og-images"`).

## 3. Read the list, then open a few

For the brand's own posts, count only matches where `brand.name` identifies that brand and
`postedBy.officialForBrand` is true. Keep other accounts (false) and unknown authorship (missing) separate.
Use the caption, `captionFacts`, palette, classification and description. Give the sample size for each pattern
("dark in 19 of 23 classified posts") and use `sourcePublishedAt` for dates.

Open up to three matching standouts with `get_reference` (one credit each): the newest, a distinctive one and an older one, so
the report can say what changed. An open is worth it for on-image text (`description.visibleText`, when there is any), a
video's stills (`video.frames`), or a missing description. View counts were captured on different days: use them to find
the brand's big launches, never to rank posts in the report.

Base what you say on what you have seen. References give images as links: if your tools can show images, download the
`previewUrl` (or an `assets` rendition) and a still or two and look at them. If they can't, work from the description,
`visibleText`, palette and classification, and say you haven't seen the images.

## 4. Report

- **Recurring patterns:** formats, hooks, visual style, colour, type, copy length and tone, with counts.
- **What changed over time,** with dates.
- **What is worth borrowing** for your person, and **what would read as copying** this brand.

Cite every reference with its posts.design link and its original source.

## Notes

- When a tool refuses a request (a credit limit, a rate limit, a plan limit, sign-in), explain the reason plainly to your person.
  `get_my_access`'s `reconnect` matters only when they want to save references.
- `rate_limited` or `in_progress` carry `retryAfterSeconds`: wait that long, then retry once. Run reads one after
  another, not all at once.
- Never call `report_problem` on your own. If posts.design is missing a brand, format or breakdown the task needs,
  tell your person, and send a one-line `report_problem` (`type: "missing"`) only if they ask or say yes when you
  offer; name only what is missing, never your person's brief.
- On Pro or Team, `get_video_breakdown` shows how one of the brand's videos is directed, beat by beat, when its
  `video.hasBreakdown` is true. Read one for the brand's biggest matching video, if any. On Free, don't call it: open the
  video with `get_reference` and work from its stills (or from its cover, caption and `video.pacing` if your tools can't open
  images), and say so.
