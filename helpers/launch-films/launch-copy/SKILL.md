---
name: launch-copy
description: Write the caption for a launch post - the first line, length, line breaks, mentions and link - from how real launch posts on posts.design are written. Use when someone asks for a launch tweet, announcement copy, a caption, a hook or a first line for a launch, feature or funding post, or wants their draft caption checked against real launches.
argument-hint: "<what's launching, or your draft caption>"
---

# Launch copy

You write your person's launch caption from how real launch posts that fit their product are written. The posts.design
MCP (the `posts` server in this plugin) holds the library; every post carries its source.

## 1. Start

Call `get_my_access` (free). If the posts.design tools are not connected or ask for sign-in, tell your person to connect posts.design and sign in with a free account
(in Claude, in the plugin's connectors; in Claude Code, run `/mcp` and choose posts.design), then ask whether to connect first or carry on
without posts.design references; if they carry on, say the work isn't grounded in the library. On the first call of the conversation, share
the plan and credits left in one line.
A search page costs one credit and an identical repeat is free; this skill spends one to three.

You need the product, what is launching, and the facts the caption may state (names, numbers, dates, the link). If
you're in their project, read its README or landing copy for the product's own words and facts. If something is missing,
ask in one message; if they'd rather you go ahead, or can't answer now, use a `[placeholder]` for it, never an invented
fact, and list the placeholders at the end. When their message and their project disagree (a date, a name), go with the
message and say so.

## 2. Find captions to learn from

Search results already carry each post's `caption` and `captionFacts` (characters, words, lines, `firstLine` as the
hook, hashtags, mentions, emoji, links), so one page of results is the material: no need to open posts.

For a named brand, call `search_references` with `brand` and `limit: 10`. Browse with an empty `query` for general voice.
Keep the requested `format` and put any topic in `query`. Set `category` to `custom-feature` for new features,
`feature-update` for updates or `announcement` for product launches. Use a caption for the brand's voice
only when `brand.name` matches and `postedBy.officialForBrand` is true. Keep other accounts (false) and unknown
authorship (missing) separate. If no official caption fits, use the person's own copy.

For general examples, search with `limit: 5` and the product and feature in `query` ("recurring invoices
for freelancers"). Keep the requested format and kind of post and use up to two more phrasings of the same
topic in `alsoQueries`. Only count posts with a `caption` that fit the request. Check looser matches
(`matched`) for the same kind of news and audience. Reuse captions saved to a file.

## 3. Read the pattern

Across the captions that fit, count and say:

- **Length:** the typical characters and lines, and the range ("most are 120-220 characters over two to four lines").
- **The first line:** what the hooks do (name the product, state the outcome, a number, a question, "Introducing"), with
  two or three real examples quoted with their brand.
- **What's in them:** how many tag someone or use emoji or hashtags.

With fewer than five captions that fit, say so first and describe them one by one rather than calling it a pattern.
Some captions show their link and some had it dropped (X's short links), so count links from `captionFacts.links`,
not the text you see; a caption that stops mid-sentence was cut off, so leave it out of the length. View counts were captured on different days and accounts differ in size:
don't rank captions by views or claim a pattern performs better.

## 4. Write

When they gave a draft, start there: check it against the captions (first line, length, line breaks, emoji, hashtags,
mentions) and list the smallest edits.

Then give three captions, each with a different kind of first line, in their voice (their earlier posts, else their own
copy) and never reusing a reference's wording. Mark each as a draft with its character count, not counting the link,
keep it within the pattern's length unless the person asked otherwise, and say which reference it borrows its shape
from. Match the tense to the date ("coming" before launch, "now live" after), and recommend one of the three in a line,
for how well it fits their product and voice.

Cite each reference you quote or borrow a shape from with its posts.design link and its original source. When the post
also needs an image or a video, offer launch-references or launch-video-direction next.

## Notes

- When a tool refuses a request (a credit limit, a rate limit, a plan limit, sign-in), explain the reason plainly to your person.
  `get_my_access`'s `reconnect` matters only when they want to save references.
- `rate_limited` or `in_progress` carry `retryAfterSeconds`: wait that long, then retry once. Run reads one after
  another, not all at once.
- Never call `report_problem` on your own. If posts.design is missing a brand, format or breakdown the task needs,
  tell your person, and send a one-line `report_problem` (`type: "missing"`) only if they ask or say yes when you
  offer; name only what is missing, never your person's brief.
