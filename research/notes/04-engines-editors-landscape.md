# 04 · Engines, editors and tooling landscape (researched 2026-12-03)

Scope: tooling for 5 to 10 min 16:9 client walkthroughs plus LinkedIn shorts, made mostly by Claude Code agents on Windows 11, i7-10850H, 16 GB RAM, CPU-only AI. Star counts and last-push dates are from the GitHub API on 2026-12-03 unless noted. **[unverified]** marks claims I could not confirm from a primary source.

**Bottom line:** keep Remotion as the default engine, keep Chatterbox (move to Turbo or Nano for speed), record with Cap or the OpenScreen fork for cursor data, and finish in DaVinci Resolve Free using Remotion's new OTIO export. Plain ffmpeg stays as the glue.

---

## 1. Programmatic video engines

| Engine | Licence / cost for us | Agent fit | CPU render | Activity (2026) | Best use |
|---|---|---|---|---|---|
| **Remotion** (React) | Source-available. Free up to 3 people; above that, Company licence: Creators $25/seat/month, or Automators $0.01/render with a $100/month minimum; Enterprise from $500/month ([pricing](https://www.remotion.dev/docs/license/pricing.md)). Our company licence is already confirmed. | Excellent: official agent skills ([remotion-dev/skills](https://github.com/remotion-dev/skills)), largest ecosystem of third-party skills ([awesome list](https://github.com/zhuyansen/awesome-claude-video-skills)) | Headless Chrome + FFmpeg ([HyperFrames comparison](https://github.com/heygen-com/hyperframes)); CPU-bound, parallel via concurrency. No benchmark for our CPU **[unverified]** | 77.4k stars, pushed 2026-12-03 ([repo](https://github.com/remotion-dev/remotion)) | Default for all walkthroughs and shorts. New: exports a composition to `.otio` for Resolve (v4.0.544+) ([docs](https://www.remotion.dev/docs/export-opentimeline)) |
| **HyperFrames** (HTML + GSAP) | Apache 2.0, "no per-render fees or commercial-use thresholds" ([repo](https://github.com/heygen-com/hyperframes)) | Very good: ships 9 agent skills, Claude Code listed ([repo](https://github.com/heygen-com/hyperframes)) | Same model: headless Chrome seeks frames, FFmpeg encodes ([repo](https://github.com/heygen-com/hyperframes)) | 95.2k stars, pushed 2026-12-03 | Fallback if Remotion licence ever lapses; good for GSAP-heavy motion pieces. One tester found its agent loop slowest (23.5 min for a 15 s brief) ([awesome list](https://github.com/zhuyansen/awesome-claude-video-skills)) |
| **Motion Canvas** (TS, canvas) | MIT ([repo](https://github.com/motion-canvas/motion-canvas)) | Fair: no official agent skills found | Browser-based render **[unverified speed]** | 20.7k stars, last push 2026-07-02; HN users called it abandoned (claim predates that push) ([HN](https://hn.nuxt.dev/item/47155375)) | Skip; slow cadence |
| **Revideo** (Motion Canvas fork) | MIT ([repo](https://github.com/midrender/revideo)) | Fair | Headless render with FFmpeg | 4.3k stars, moved to midrender/revideo, last push 2026-07-15 | Skip; small and quiet |
| **Editly** (JSON spec, Node) | MIT ([repo](https://github.com/mifi/editly)) | Good (declarative JSON is easy for agents) | FFmpeg + canvas, light | 5.7k stars, last push 2025-05-12 (stale) | Skip; ffmpeg covers it |
| **MoviePy** (Python) | MIT; v2 introduced breaking changes ([README](https://raw.githubusercontent.com/Zulko/moviepy/master/README.md)) | Good for simple cuts; agents often mix v1/v2 APIs **[unverified]** | Slow for effects-heavy work **[unverified]** | 15.3k stars, pushed 2026-08-26 | Quick Python cut/concat scripts only |
| **Plain ffmpeg** | LGPL/GPL, free | Excellent: every agent knows it | Fastest on CPU for cut, concat, mux, loudnorm, burn-in | N/A | Always in the stack: assembly, audio mix, captions, encodes |
| **Manim CE** (Python) | MIT ([repo](https://github.com/ManimCommunity/manim)) | Good | CPU Cairo renderer, fine for diagrams | 43.3k stars, pushed 2026-12-03 | Occasional technical/maths explainer scene, rendered to clip and dropped into Remotion |

**Recommendation:** Remotion is the default (licence settled, best agent tooling, OTIO hand-off to Resolve). Use ffmpeg for assembly and audio. Keep HyperFrames as the licence-free fallback and for GSAP pieces. Manim only for diagram scenes. Drop Motion Canvas, Revideo, Editly, MoviePy.

---

## 2. Timeline editors for the human final touch

| Editor | Licence / cost | Maturity | Agent-scriptable? |
|---|---|---|---|
| **DaVinci Resolve Free** | Free (Studio is paid) | Industry grade | Since **21.1**, "Advanced scripting now requires DaVinci Resolve Studio" and Python moved to Studio ([Blackmagic 21.1 readme](https://www.blackmagicdesign.com/support/content/readme/59dd4eef1f4941c29fb8dc48b33f5c87)). Imports `.otio` timelines (File > Import > Timeline) ([Remotion docs](https://www.remotion.dev/docs/export-opentimeline)). So: agent builds in Remotion, exports OTIO, human finishes in Resolve. |
| **Kdenlive** | GPL-3.0, free ([repo](https://github.com/KDE/kdenlive)) | Mature, pushed 2026-12-03 | Project file is MLT XML (renderable headless with `melt`, [MLT](https://www.mltframework.org/)). Native OTIO import/export rewritten in 25.04; bug reports on track order when going to Resolve ([KDE bug](https://bugs.kde.org/show_bug.cgi?id=503692), [discuss](https://discuss.kde.org/t/video-tracks-order-when-importing-exporting-as-opentimelineio-in-kdenlive-25/34745)) |
| **Shotcut** | GPL-3.0, free ([repo](https://github.com/mltframework/shotcut)) | Mature, 15.9k stars | MLT XML project, renderable with `melt` ([MLT](https://www.mltframework.org/)) |
| **OpenShot** | GPL, free ([repo](https://github.com/OpenShot/openshot-qt)) | Mature but weaker performance reputation **[unverified]** | libopenshot has Python bindings **[unverified depth]** |
| **Olive** | GPL-3.0 ([repo](https://github.com/olive-editor/olive)) | Alpha; last push 2024-12-05 | No. Skip. |
| **Blender VSE** | GPL, free | Mature | Fully scriptable via `bpy` Python API ([Blender API](https://docs.blender.org/api/current/)); OTIO add-on exists ([Blender Studio](https://studio.blender.org/blog/opentimelineio-in-blender)). Clunky for editors. |
| **OpenCut** | MIT ([repo](https://github.com/OpenCut-app/OpenCut)) | Real and hugely starred (99.8k), owned by the OpenCut-app org, no named lead on the page; fal.ai sponsor. README says it is "being rewritten from the ground up"; opencut.app still runs the classic version; MCP server, headless mode and Editor API are planned, not shipped ([repo](https://github.com/OpenCut-app/OpenCut)) | Not yet. Watch, do not adopt. |

**Recommendation:** DaVinci Resolve Free for the human pass, fed by Remotion's OTIO export. If an agent must edit a timeline file directly, use Kdenlive/Shotcut MLT XML (render with `melt`) or OTIO. Do not pay for Resolve Studio just for scripting; agents already script in Remotion.

---

## 3. Free alternatives to other Adobe apps

| Adobe app | Free alternative | Notes |
|---|---|---|
| Photoshop | **GIMP 3** ([gimp.org](https://www.gimp.org/)), **Krita** ([repo](https://github.com/KDE/krita), GPL-3.0), **Photopea** ([photopea.com](https://www.photopea.com/), browser, free with ads, PSD-compatible) | Photopea is the fastest swap for PSD files from clients |
| Illustrator | **Inkscape** ([inkscape.org](https://inkscape.org/)) | SVG native, which drops straight into Remotion |
| After Effects | **Remotion** itself, **Blender** ([blender.org](https://www.blender.org/)), **Natron** ([repo](https://github.com/NatronGitHub/Natron), GPL-2.0, still pushed 2026-12-03) | For our videos, Remotion replaces AE; Natron only for node compositing |
| Audition | **Audacity** ([repo](https://github.com/audacity/audacity), active) | Plus ffmpeg `loudnorm` for scripted loudness |

---

## 4. Screen recording with auto zoom on Windows

| Tool | Windows | Auto zoom | Cursor/click data | Licence / cost |
|---|---|---|---|---|
| **Cap** ([repo](https://github.com/CapSoftware/Cap)) | Yes, native Rust app | Yes, "auto segments (auto-generated from clicks)" | Records cursor data and keypresses as separate tracks; exports transparent cursor-only MOV; agent-oriented `cap` CLI ([cap.so llms-full](https://cap.so/llms-full.txt)). Raw cursor JSON export **[unverified]** | AGPL-3.0 (some crates MIT); free locally. 25.9k stars, pushed 2026-12-03 |
| **OpenScreen (original)** | Yes | Yes | No | MIT, **archived**; README points to the fork ([README](https://raw.githubusercontent.com/siddharthvaddem/openscreen/main/README.md)) |
| **getopenscreen/openscreen** (fork) | Yes (Store or GitHub release) | Yes, follows cursor; AI assistant adds a zoom on every click | Yes: CLI records headlessly, edits the `.openscreen` project JSON (zooms, trims), renders with `--json` NDJSON output ([README](https://github.com/getopenscreen/openscreen)) | MIT, 8.7k stars, pushed 2026-12-03; "rough edges and occasional breaking changes" |
| **OBS Studio** ([repo](https://github.com/obsproject/obs-studio)) | Yes | No (plugins only **[unverified]**) | No native click log | GPL-2.0, free. Best raw capture quality |
| **ScreenToGif** ([repo](https://github.com/NickeManarin/ScreenToGif)) | Yes | No | Shows clicks in its editor **[unverified]** | MS-PL, free. GIFs only, not walkthroughs |
| **FocuSee** | Yes and macOS | Yes (AI auto zoom) | Not documented | Paid; prices conflict across third-party sites ($59/yr to $179.99 lifetime) **[unverified]** ([Capterra](https://www.capterra.com/p/10016993/FocuSee/)) |
| **Screen Studio** | **No**, macOS only as of 2026 ([ScreenSnap](https://www.screensnap.pro/blog/screen-studio-for-windows)) | Yes | N/A | ~$29/month **[unverified]** |

**Recommendation:** for human recordings, **Cap** (polish plus separate cursor track). For agent pipelines that need click data in a file, the **getopenscreen fork** (project JSON + CLI) is the best fit. For web apps, skip screen recording entirely and drive Playwright (see section 6), which gives exact click coordinates for free.

---

## 5. Local TTS / voice cloning on CPU (2026)

| Model | Cloning | CPU suitability | Commercial licence |
|---|---|---|---|
| **Chatterbox family** ([repo](https://github.com/resemble-ai/chatterbox), MIT, 28.4k stars, pushed 2026-11-04) | Yes, zero-shot | **Turbo** 350M, one-step decoder, less compute; **Nano** 110M, "3x faster than realtime on 8 CPU cores"; **Multilingual V3** 500M, 23+ languages incl. Arabic and Hindi ([README](https://github.com/resemble-ai/chatterbox)) | MIT. Every output carries an imperceptible PerTh watermark ([README](https://github.com/resemble-ai/chatterbox)) |
| **F5-TTS** ([repo](https://github.com/SWivid/F5-TTS)) | Yes | Diffusion, slow on CPU **[unverified]** | **No**: code MIT, weights CC-BY-NC ([README](https://github.com/SWivid/F5-TTS)) |
| **XTTS v2** | Yes | Usable on CPU **[unverified]** | **No**: Coqui Public Model License is non-commercial; Coqui shut down so no commercial licence can be bought ([HF licence](https://huggingface.co/coqui/XTTS-v2), [discussion](https://github.com/coqui-ai/TTS/discussions/4145)). Maintained fork: [idiap/coqui-ai-TTS](https://github.com/idiap/coqui-ai-TTS) |
| **Kokoro** 82M ([repo](https://github.com/hexgrad/kokoro)) | **No** cloning | Very fast on CPU **[unverified figure]** | Apache-2.0; last push 2025-08 |
| **Qwen3-TTS** 0.6B / 1.7B ([repo](https://github.com/QwenLM/Qwen3-TTS)) | Yes, 3-second clone | 0.6B may be workable on CPU **[unverified]**; one skill uses it on NVIDIA GPU, Kokoro on CPU ([autoRecording](https://github.com/OrrrGE/autoRecording)) | Apache-2.0. 10 languages, no Arabic |
| **Fish Speech / OpenAudio** ([repo](https://github.com/fishaudio/fish-speech)) | Yes | GPU-oriented **[unverified]** | Fish Audio Community Licence (2026-10-13): free commercial use only under USD 500k annual revenue; delivering only generated audio to a client is carved out ([LICENSE](https://github.com/fishaudio/fish-speech/blob/main/LICENSE)). Needs legal read |
| **IndexTTS-2** ([repo](https://github.com/index-tts/index-tts)) | Yes | GPU-oriented **[unverified]** | bilibili Model Licence: commercial OK unless >100M MAU or >RMB 1bn revenue ([LICENSE](https://github.com/index-tts/index-tts/blob/main/LICENSE)) |
| **VibeVoice** ([repo](https://github.com/microsoft/VibeVoice)) | TTS code was **removed** 2025-09-05 for misuse; only Realtime-0.5B (preset voices) and ASR remain | ASR-BitNet runs real-time on CPU | MIT, but no cloning path. Its ASR is the interesting part |

**Is Chatterbox still right? Yes.** It is the only option here that is MIT, clones voices, has a CPU-sized model (Nano/Turbo) and covers Arabic for MEA clients. Action: test **Turbo** and **Nano** against the current model on our CPU for speed versus quality; use Multilingual V3 for Arabic. Note the i7-10850H has 6 cores, fewer than Nano's 8-core benchmark, so expect slower than 3x realtime **[unverified]**.

---

## 6. New repos and skills worth a look (not in our known list)

| Repo | Stars | What is worth taking |
|---|---|---|
| [Vincentwei1021/video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) | 24.5k, Apache-2.0 | Remotion product promos from real page captures; library of 124 shot recipe cards; frame QA; browser "Motion Workbench" for edits. Steal the shot-recipe idea |
| [OpenMontageInc/OpenMontage](https://github.com/OpenMontageInc/OpenMontage) | 85.3k, **AGPL-3.0** | Agentic video production system, 12 pipelines. Read for pipeline design; AGPL is a caution for client delivery code |
| [zhuyansen/awesome-claude-video-skills](https://github.com/zhuyansen/awesome-claude-video-skills) | 3.3k | 598 video skills, security graded, 16 tested end to end. Useful index; notes Claude Code with no skill passed all checks |
| [noamdorr/saas-product-demo-video](https://github.com/noamdorr/saas-product-demo-video) | 85, MIT | Remotion SaaS demo skill: asset-intake questionnaire, beat-synced cuts, render-and-check loop (contact sheets, jerk report), 90 gotchas. Works on Windows via Git Bash |
| [OrrrGE/autoRecording](https://github.com/OrrrGE/autoRecording) | 28, MIT | Story file to 1080p60 demo: Playwright record, camera moves, chapters, Kokoro (CPU) or Qwen3-TTS narration, Whisper verification. Closest match to our walkthroughs |
| [gnawbit/tabretake](https://github.com/gnawbit/tabretake) | 82, MIT | Record a flow once to JSON, replay after UI changes to regenerate GIF and 9:16 video. Good for LinkedIn shorts that stay current |
| [harlamenko/silky-recorder](https://github.com/harlamenko/silky-recorder) | 4, MIT | JSON scenario to MP4: animated cursor, zooms, captions, TTS, click sounds, runs in CI |
| [snomiao/demowright](https://github.com/snomiao/demowright) | 2, MIT | Playwright plugin adding visible cursor, keystroke badges, auto-slowdown, subtitles to test videos. Small, easy to borrow |
| [Vincentwei1021/anything2explainer](https://github.com/Vincentwei1021/anything2explainer) | 3.9k | Topic in, narrated explainer out (sibling: [video-talkcraft](https://github.com/Vincentwei1021/video-talkcraft), 2.7k). Pattern for voiceover-led explainers |
| [microsoft/skill-recorder](https://github.com/microsoft/skill-recorder) | 6.0k, MIT | Captures clicks, windows and narration of a real session and turns it into steps. Not a video tool, but a way to capture a client workflow as a script for the demo |

Stars are point-in-time; small repos (under 100 stars) are early and unproven.

---

## Recommended stack

Make **Remotion** the single default engine for 5 to 10 min walkthroughs and LinkedIn shorts (licence already confirmed, best agent skills, and since v4.0.544 it exports OTIO), with **ffmpeg** for assembly, loudness and captions and **HyperFrames** kept as the Apache-licensed fallback. Capture web products with **Playwright** scripts, borrowing patterns from autoRecording, silky-recorder and demowright, because exact click coordinates drive zooms without guessing. For non-web or human recordings, use **Cap**, or the **getopenscreen/openscreen** fork when an agent needs the project JSON and CLI. Keep **Chatterbox**: try **Turbo/Nano** for CPU speed and **Multilingual V3** for Arabic, and avoid F5-TTS and XTTS v2 for client work (non-commercial weights). Do the human final pass in **DaVinci Resolve Free** by importing Remotion's OTIO export; Python scripting in Resolve is now Studio-only (21.1), so do not plan agent control of Resolve. Use Photopea or GIMP, Inkscape and Audacity for assets. Watch OpenCut's rewrite (MCP server and headless mode are planned) but do not adopt it yet.
