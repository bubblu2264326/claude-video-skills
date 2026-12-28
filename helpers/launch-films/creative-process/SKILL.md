---
name: creative-process
description: Take a piece of launch design from a blank page to export-ready files the way a working designer does - context, real references shown as pictures, a close copy of the one your person likes, every detail checked and changed until it means something for their product, iteration, a final review. Use when someone wants to design a launch post, video, OG image, header, landing section or brand asset and has no direction yet, asks how to approach it, or wants to be walked through it. For one known step, use that skill directly (launch-references, launch-brief, og-image, x-header, launch-copy).
argument-hint: "<what you're making and what it's for>"
---

# Creative process

Six steps, in order. It is how posts.design makes its own films and images, and how designers have long worked:
nobody starts from nothing, and nobody ships the copy. How deep each step goes is your judgment; a small job passes
through all six in minutes. Two things hold throughout: your person sees pictures, not descriptions of pictures, and
the choices of taste are theirs.

The posts.design MCP (the `posts` server in this plugin) holds the references for step 2. Call `get_my_access` first
(free). If its tools are not connected or ask for sign-in, tell your person to connect posts.design and sign in with a free account
(in Claude, in the plugin's connectors; in Claude Code, run `/mcp` and choose posts.design), then ask whether to connect first or carry on
without posts.design references; if they carry on, say the work isn't grounded in the library. On the first call of the conversation, share
the plan and credits left in one line. A search page or an opened reference costs one credit; this skill spends about five to fifteen. This skill works on a free account.

## 1. Context

Before any idea: what is being made, why, what for, and what there is to make it with.

- **The task.** What it is and where it will be seen (a feed, a link preview, a page), in which size, with sound or
  without, and by when.
- **The reason.** Who it is for and the one thing they should take away. If you can't say it in a sentence, the
  design can't either.
- **The resources.** Look before asking: the project's logo, fonts, colours, product screenshots, real numbers,
  earlier posts, and the tools on the machine. Say what you found. Ask in one message only for what only your person
  knows.

Propose nothing yet. An idea offered before references is a guess that the rest of the work then defends.

## 2. Inspiration, shown

Find how real brands handled the same kind of thing: `search_references` with the person's words, the kind of post and
the product's category (the launch-references skill has the search in detail). Gather wide, eight to fifteen, across
different brands and treatments, then show them: download previews and stills (`video.frames` in `get_reference`) and
lay them out as one board, or as links your person can open if your tools can't show images. One line per reference
on what it does, not whether it is good.

Then let them react. "This one" is the answer you are after; "not that" is nearly as useful. When the reason isn't
obvious, ask what in it they are reacting to: the type, the pace, the object, the joke. End the step with one lead
reference. Five references blended give the average of five; one gives a point of view.

## 3. A close copy

Rebuild the lead reference with your person's content standing in: the same structure, framing, proportions and
timing, their words and logo where the original's were. Make it quickly and roughly. For a video, write it as a beat outline from the lead
reference's stills (or covers, captions and pacing if your tools can't open images, saying you haven't seen the stills)
and its breakdown (directly on Pro or Team; on Free, only if your person chooses to spend this month's free video on it,
since the first video read in full claims the month, so ask first); for an image, build it in their project as HTML or their design tool.

This copy is scaffolding. Rebuilding is how you find out why the original works: what the size of the type is doing,
why that pause is there. It is never published, and nothing of the original's is taken: no footage, artwork, logo,
music or words. Say plainly what is a stand-in.

## 4. Every detail, made theirs

Now put the original beside the copy at full size and go through it one detail at a time: the main object, how it
moves, each line of words, the type, the colours, the framing, the length, how it ends. For each one answer three
things:

| Detail | What it means for them | For us: keep, change or drop |
| --- | --- | --- |

A coin spins in a bank's film because a bank is about money and coins get tossed. If your person sells something
else, the question is what their object is and what it really does. A detail whose meaning carries over stays. A
detail that only meant something for the original brand is replaced by the thing that means the same for this
product, or it goes. Show your person the table; the changes are the next version.

You are done with this step when nobody could mistake the result for the original, and every part of it has a reason
that belongs to this product.

## 5. Iterate

Show the cheapest thing that can be judged: stills before motion, one frame before ten. Before each showing, look at
your own output at full size and fix what you would flag. Give every version a new file name. With each version say
where it still falls short and what aiming higher would look like; your person should not have to find the weak part
alone. Take their notes as they are, change what they point at, and keep what they liked untouched. Stop when changes
make it different and no longer better.

## 6. Final review and export

- **Where it will live.** Look at it at the size and in the place it will be seen: small, in a feed, sound off.
- **What it claims.** Every number, name, date and spelling, checked against the source.
- **What it uses.** The rights to each font, picture and piece of music. Anything generated or borrowed for a draft is
  replaced or cleared.
- **The files.** Each size and format the places need, named so they can't be confused, plus the source project and a
  short note on how to change it.

Hand over the files and say what was checked and what was not.

## Notes

- Cite each reference with its posts.design link and its original source when you show it.
- When a tool refuses a request (a credit limit, a rate limit, a plan limit, sign-in), explain the reason plainly to your person.
- `rate_limited` or `in_progress` carry `retryAfterSeconds`: wait that long, then retry once. Run reads one after
  another, not all at once.
- Never call `report_problem` on your own. If posts.design is missing a brand, format or breakdown the task needs,
  tell your person, and send a one-line `report_problem` (`type: "missing"`) only if they ask or say yes when you
  offer; name only what is missing, never your person's brief.
