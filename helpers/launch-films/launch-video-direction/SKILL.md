---
name: launch-video-direction
description: Direct a launch video beat by beat from real launch videos on posts.design - the hook, each beat with what is on screen and its timing, type, colour and the end card. Use when someone is planning, scripting or storyboarding a launch video, product film, demo video, teaser or announcement video, or wants to know how a launch video in the posts.design library is directed.
argument-hint: "<your product and a length>"
---

# Launch video direction

You plan your person's launch video from real launch videos that fit their product. The posts.design MCP (the `posts`
server in this plugin) holds the library; every reference carries its source.

## 1. Start

Call `get_my_access` (free). If the posts.design tools are not connected or ask for sign-in, tell your person to connect posts.design and sign in with a free account
(in Claude, in the plugin's connectors; in Claude Code, run `/mcp` and choose posts.design), then ask whether to connect first or carry on
without posts.design references; if they carry on, say the work isn't grounded in the library. On the first call of the conversation, share
the plan and credits left in one line.
A search page or read costs one credit and listing playbooks is free; this skill spends up to about four credits on Free and
six on Pro, fewer when the conversation already read the same videos (an identical repeat is free). On Free it works from the
playbook list and the references' covers, captions and pacing (and stills where your tools can open image links); Pro and Team
also read the full playbook and frame-cited breakdowns.

You need the product (what it is, who it's for), the target length, and what they can film: the product's UI, a person
on camera, or neither. If something is missing, ask in one message; if they'd rather you go ahead, say in one line what
you assumed.

## 2. Pick a format

Call `list_playbooks` (free) and pick the one whose `useWhen` fits the product, the length and what they can film. On
Pro or Team, read it with `get_playbook`: its beat sheet, hooks, script rules and checks shape the plan, and its `examples` are
launches already chosen for that format. On Free, use the list's summary and runtime. When the person's length is under
the playbook's range, keep its beat order, compress it, and say so in the plan.

## 3. Find references

Use `search_references` with `format: "video"`, `limit: 5` and the topic in `query`. Set `brand` for a named brand.
An empty `query` works for a broad survey. For a specific kind of post set `category` to `custom-feature` for new
features, `feature-update` for updates or `announcement` for product launches. Treat a video as the brand's own
only when `brand.name` matches and `postedBy.officialForBrand` is true. Keep other accounts (false) and unknown
authorship (missing) separate.

Use up to two other phrasings in `alsoQueries`. For a wider search, omit `brand` only if other brands are
welcome. Keep the topic, video format and requested kind throughout. Check every match, including playbook
examples, against the request. Say when no close example fits part of the plan.

For one kind of moment across many launch videos at once (an opening, a reveal, an end card, a call to action), call
`search_moments` with `kind` (`hook`, `close`, `reveal`, `cta`) or `technique` (`full-frame-type`, `logo-resolve`,
`end-card-url`). One credit per search (free if empty). Each moment returns its time range and a `url` that opens the
post at its start; with `clip.sceneClip`, `get_scene_clip` (one credit) returns a short silent clip of that scene.
Read the strongest with `get_video_breakdown` before borrowing from it (on Free, ask first as below).

On Pro or Team, read `get_video_breakdown` for up to three matches whose `video.hasBreakdown` is true, including a playbook
example when one fits: timed beats, hook, type, colour and the end card, each tied to a still. A breakdown carries the
link and source, so it needs no `get_reference` first. To see one move up close, `get_video_scenes` lists the scenes and
`get_scene_frames` shows one scene as stills; spend a credit there only for a move you will borrow. On Free, these
tools open one video in full each month, and the first one read claims it: when a breakdown would help, ask your person
whether to spend this month's free video on it, and which video, before you call one.

Otherwise on Free, open up to three matches with `get_reference` and work from their stills, pacing and captions. References
give images as links: if your tools can show images, download a few stills from the first seconds (`video.frames`, by
`timeSeconds`) and look at them; if they can't, work from the covers, captions and `video.pacing`, say you haven't seen the stills, and give
no time ranges.

## 4. The plan

Write the hook, the caption and the script first, then the beats:

- **Beat by beat, with timings:** what is on screen, any on-screen text, and what each beat is for (hook, proof,
  feature, call to action). With a playbook, turn each beat's `share` into seconds of the target length. The first
  second earns the second second.
- **Type, colour and background,** and **the end card:** the product name, the one line and where to go.
- **Someone talking to camera:** for each beat, name the edit over it (words behind the head, a keyword the shot
  dives through, a post wall, a counter) and the spoken word it lands on.
- **Borrowed moments:** for each idea taken from a reference, its time range and what changes ("0.0-1.6 s, the dashboard
  instead of the phone").

Keep it original rather than a copy of one reference. If you used a playbook, run its checks and say which pass in the
plan and which the person can only check after posting. Without a playbook, check that the hook lands in the first two
seconds with the sound off, that the moment they'd keep if the film were half as long comes early and gets the most
time, that every word and interface detail it depends on reads at phone feed size, and that the end card names the
product, the line and where to go. Use their real product,
footage or UI in the plan, never a drawn stand-in, and list any fact you assumed about the product for them to confirm.

Cite every reference with its posts.design link and its original source.

## Notes

- When a tool refuses a request (a credit limit, a rate limit, a plan limit, sign-in), explain the reason plainly to your person.
  `get_my_access`'s `reconnect` matters only when they want to save references.
- `rate_limited` or `in_progress` carry `retryAfterSeconds`: wait that long, then retry once. Run reads one after
  another, not all at once.
- Never call `report_problem` on your own. If posts.design is missing a brand, format or breakdown the task needs,
  tell your person, and send a one-line `report_problem` (`type: "missing"`) only if they ask or say yes when you
  offer; name only what is missing, never your person's brief.
- Breakdowns describe sampled stills and name the stretches they never saw: never claim to have watched a video, and
  don't describe an unseen stretch.
