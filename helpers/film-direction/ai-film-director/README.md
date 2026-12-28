# AI Film Director — an Agent Skill

One skill that takes an AI-generated short film from story to a jury-ready cut. It combines
two layers:

- **Competition layer** — measured analyses of two festival winners, two winning story
  models, competition rules and eligibility (minimum AI share, required tools), a jury rubric,
  and a gated 8-phase film workflow.
- **Craft layer** — a 13-step directing and previs pipeline: subtext, beats, director's book,
  blocking, shot list, keyframes, tool adapters, motion prompts (S1–S4), sound, edit, and coded
  QC and repair (F1–F19). Plus genre playbooks, a prompt lexicon, and 20 director style lenses.

## Benchmarks inside

| Film | Award | Model |
|---|---|---|
| "Listen to Meh" — PURGA Studio | 1st Place, Higgsfield Global Film Festival | Wordless fable |
| "LILY" — Zoubeir Jlassi | $1M Global AI Film Award (Google Gemini × 1 Billion Followers Summit) | Dialogue drama |

## Install

The repository root is the skill folder (`SKILL.md` at the top level).

**Claude Code — for all your projects**

```bash
git clone https://github.com/heshamzaghloul627/ai-film-director.git ~/.claude/skills/ai-film-director
```

**Claude Code — for one project**

```bash
git clone https://github.com/heshamzaghloul627/ai-film-director.git .claude/skills/ai-film-director
```

On Windows use `%USERPROFILE%\.claude\skills\ai-film-director`.

**Claude.ai / Claude Desktop** — download the repository as a ZIP and upload it under
Settings → Capabilities → Skills.

**Other agents that read Agent Skills** — place the folder wherever the agent loads skills from.

Restart the session; the skill loads automatically when you talk about a film, or call it by
name (`/ai-film-director` in Claude Code).

## Use

```text
Here is my story for the <competition>: ... Direct it.
Analyse this winning film: <YouTube URL>
Block this two-hander and give me a shot list.
Turn this keyframe into a Veo prompt.
The face changes between shots and it looks like a slideshow — fix it.
Score my rough cut like a jury.
Do this scene in the style of Villeneuve.
```

For a competition film the skill works phase by phase and waits for your approval:
brief → beats → director's book → shot plan → prompts → take review → sound and edit → jury review.

## Optional tools

`scripts/analyze_film.py` measures any reference film: shot list, average shot length, longest
shots, contact sheets, loudness curve, burned-in subtitle strips.

- Needs `ffmpeg` and `ffprobe` on PATH, Python 3.8+.
- For URLs: `pip install yt-dlp`.

```bash
python scripts/analyze_film.py "https://www.youtube.com/watch?v=..." out/ --subs
```

`scripts/grade.py` finishes the picture: measures every clip (black, mid, white, colour cast,
exposure flicker), matches each clip to a reference shot, builds look LUTs from restrained
presets or a params file, deflickers, debands, adds luma grain and renders a tagged Rec.709
ProRes or H.264 master. The `.cube` files load into DaVinci Resolve for a colorist.

```bash
python scripts/grade.py batch clips/sc01 --ref clips/sc01/SH03.mp4 --look look.cube --deflicker --deband --grain 6 --out grade/sc01
```

**Suno MCP (score generation).** `references/suno-scoring.md` drives the **official Suno MCP**
(`https://api.suno.com/mcp`), signed in to your own paid Suno account (Pro or Premier, which assign
ownership of the output to you). It handles instrumental mode, extend, cover, section edit, stems
and WAV download. To add it to your film project:

```bash
claude mcp add --transport http --scope project suno https://api.suno.com/mcp
# then /mcp → suno → authenticate (you sign in to Suno yourself)
```

Generation uses your Suno plan's credits. Commercial use requires a permitted download, and Suno's
watermark/metadata must stay on the file. Third-party Suno resellers are not used: their output
rights are less clear. Without the MCP, the same prompts work pasted into suno.com.

## Structure

```text
SKILL.md                      master skill: routing, rules, film workflow, 13-step pipeline
references/
  winning-patterns.md         what juries reward (story models, devices, rhythm, music, eligibility)
  listen-to-meh-analysis.md   benchmark: wordless fable
  lily-analysis.md            benchmark: dialogue drama
  competition-rubric.md       jury pillars, known rule sets, red flags
  cinematic-language.md  blocking-and-staging.md  lighting-and-color.md  continuity-bible.md
  editing-and-assembly.md  color-grading-and-finishing.md  sound-and-dialogue.md
  suno-scoring.md  genre-playbooks.md
  product-and-macro.md
  production-workflow.md  prompt-lexicon.md  failure-modes.md
  ai-video-tool-adapters.md  image-model-adapters.md
  director_styles/            20 optional director lenses + comparisons
assets/                       templates: author decisions, film brief, production log, beat sheet, director's book,
                              shot plan, keyframe/video prompts, sound plan, edit timeline, QC
scripts/analyze_film.py       reference-film measurement
scripts/grade.py              shot matching, look LUTs, deflicker/deband/grain, master render
scripts/review_prep.py        contact sheets for the user's review (frames, pairs, audio, sync)
```

## Credits and license

MIT — see `LICENSE`. The craft layer incorporates **cinematic-director** by wangzhang-wu
(<https://github.com/wuwangzhang1216/DirectorSKILL>, MIT), and Suno prompt craft adapted from
bitwize-music-studio/claude-ai-music-skills (CC0-1.0). See `THIRD_PARTY_NOTICES.md`.
The benchmark films belong to their creators and are not distributed here; the analyses describe
them for study.
