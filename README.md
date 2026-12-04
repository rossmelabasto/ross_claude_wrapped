# ross_claude_wrapped

A **Spotify Wrapped-style video of your Claude Code year**. It reads the transcripts Claude Code already keeps on your machine (`~/.claude/projects`), counts things, and renders a 58-second vertical video (1080×1920, ready for Reels / TikTok / Shorts) with a soundtrack that changes groove on every scene. It can also render **share cards** (PNG, story 9:16 and post 4:5) like "Your coding self", "Your top moments" and collectible top-tool / top-folder cards.

Everything runs locally. Nothing is uploaded, and there is no API key and no account.

[Español](README.es.md) · [Website](https://claude-wrapped.rossmel.com)

![Preview of the eleven scenes](docs/preview.jpg)

*Preview rendered with invented demo numbers. Look: dark grainy background, blurred iridescent shapes, wide heavy type, pastel accents. The full demo video is in the [latest release](https://github.com/rossmelabasto/ross_claude_wrapped/releases/latest).*

## What's in the video

| # | Scene | Shows |
|---|-------|-------|
| 1 | Intro | your period and the year |
| 2 | Messages | prompts you wrote, sessions, active days |
| 3 | Hours | active working time (pauses over 30 min don't count) |
| 4 | Word of the year | your most used word + how often you said please / thanks |
| 5 | Favourite hour | an hour-by-hour histogram |
| 6 | Streak | longest run of consecutive days, busiest day |
| 7 | Actions | tool calls and your top tools (MCP servers are grouped) |
| 8 | Models | share of responses per model |
| 9 | Tokens | tokens Claude wrote, in "novels" |
| 10 | Folders | the four folders where you talked to Claude the most |
| 11 | Finale | your "user type", e.g. *Night Owl Orchestrator* |

## Quick start

You need Node.js 20 or newer. The first render downloads a headless Chrome (about 100 MB) that Remotion uses.

```bash
git clone https://github.com/rossmelabasto/ross_claude_wrapped
cd ross_claude_wrapped
npm install
node bin/cli.mjs                  # this year, in English  ->  claude-wrapped-2026.mp4
node bin/cli.mjs --lang es        # in Spanish
```

A render takes about two minutes. If you would rather not download Chrome, point it at one you already have: `--browser /usr/bin/chromium`. On a 16 GB machine add `--concurrency 3`.

### Options

```
-l, --lang <en|es|pt|fr> language of the video (default: en)
    --prices <i,o,cr,cw>  USD per million tokens (input, output, cache read, cache write): adds an estimated-cost line. You supply the prices; nothing is looked up
-y, --year <YYYY>        calendar year to summarise (default: the current year)
    --all                use all your history instead of one year
    --since / --until    custom date range, YYYY-MM-DD
-o, --out <file.mp4>     output file
    --stats-only         print the numbers as JSON and exit (no video)
    --stats <file.json>  render from a stats file instead of reading ~/.claude
    --anon-folders       show "project A, B, C..." instead of your folder names
    --no-music           render without the soundtrack
    --music <file>       use your own audio (57.5 s)
    --cards              also render the share images into <out>-cards/
    --cards-only         render only the share images (fast, no video)
    --projects-dir <dir> transcripts folder (default: $CLAUDE_CONFIG_DIR/projects or ~/.claude/projects)
    --browser <path>     use this Chrome/Chromium
    --concurrency <n>    render threads
    --crf <n>            quality, 18 (best) to 30 (smallest). Default 22
```

## Honest numbers
- **Period.** Claude Code deletes old transcripts after a while (`cleanupPeriodDays` in `~/.claude/settings.json`). If your history does not reach 1 January, the intro says "SINCE 17 SEP" instead of "YOUR 2026", and the CLI warns you. Raise that setting to keep more for next time.
- **Only what you typed.** Entries marked by Claude Code as not human (`origin.kind`) or sent through the SDK (`promptSource: sdk`, e.g. `claude -p`) are excluded; older transcripts fall back to a heuristic.
- **Format changes.** If Claude Code changes its transcript format, the CLI warns when it recognises nothing or cannot parse many lines, instead of printing a plausible-looking wrong video.
- **Little data.** With very short histories, empty scenes are replaced (busiest weekday, longest session) rather than shown blank.

## Share cards

![Share cards](docs/cards.jpg)

```bash
node bin/cli.mjs --cards-only            # 12 PNGs: 6 cards x (story 1080x1920, post 1080x1350)
node bin/cli.mjs --cards --lang es       # video + cards, in Spanish
```

Cards: `self` (your coding self, a collectible card), `moments` (your five numbers), `year` (your big number), `top-tool`, `top-folder` and `top-word`. They carry the same text as the video, so `--anon-folders` also applies to them.

## Privacy

- It only **reads** `~/.claude/projects/**/*.jsonl` and writes the mp4 where you tell it to. No network calls except the one-time Chrome download by Remotion.
- What can end up on screen: counts, dates, model names, tool names, **your most used words** (single words, taken from the first 700 characters of each prompt, with code blocks, URLs and paths removed) and **folder names** (just the last path segment).
- Before you post it: the CLI prints **what will appear on screen** (words, folders, tools, models) every time. Use `--anon-folders` for client folder names and `--exclude-words a,b` for words you don't want to show; `--stats-only` prints the numbers without rendering.
- Check it yourself: on Linux, `unshare -rn node bin/cli.mjs --cards-only --browser /usr/bin/chromium` renders inside a namespace without network. Install with `npm ci --ignore-scripts`. Details in [SECURITY.md](SECURITY.md).

## As a Claude Code skill

`skills/claude-wrapped/SKILL.md` lets Claude Code run this for you ("make my Claude Wrapped"). The skill only runs the CLI and is told never to read your transcripts itself. Copy the folder to `~/.claude/skills/claude-wrapped/` to install it.

## How the numbers are counted

- **Messages**: entries you typed. Tool results, `<system-reminder>` injections, compaction summaries and sub-agent turns are excluded. Resumed sessions copy their history into a new file, so every entry is counted once by its id.
- **Prompts from automation**: messages sent through `claude -p` or the SDK look the same as typed ones in the transcript, so they are counted too.
- **Active hours**: the time between consecutive events when the gap is under 30 minutes.
- **Tool calls and tokens**: one Claude response is written once per content block; each tool call is counted once by id and a response's token usage once by message id (the largest value seen).
- **"Novels"**: output tokens × 0.75 words per token ÷ 80 000 words per novel. It is a joke with a formula, not a measurement.
- **Dates and hours** use your computer's time zone (set `TZ=...` to override).
- **User type**: *when* you work (night owl ≥ 40 % of messages between 8 pm and 5 am, early bird ≥ 30 % between 5 and 10 am, day shift ≥ 50 % between 9 and 6 pm) plus *how* you work (8+ folders with real use → orchestrator; otherwise your top tool decides). It is meant to make you smile.

## Customising

```bash
npm run studio     # live preview of the video in Remotion Studio, with demo numbers
```

- **Text and languages**: everything visible is in `src/video/i18n.ts`. To add a language, add a key to `text` and a number locale to `locales`, then allow it in `bin/cli.mjs`.
- **Look**: accents, fonts and timing grid in `src/video/theme.ts`, background and type helpers in `src/video/visual.tsx`, scenes in `src/video/Wrapped.tsx`, share cards in `src/video/cards.tsx`.
- **Numbers**: `src/analyze.mjs` is a plain async function (`analyze({ year })`) that you can import in your own scripts.

## The music

The soundtrack in `public/music.mp3` was composed for this project as code: `music/compose.py` writes a MIDI file and renders it with [FluidSynth](https://www.fluidsynth.org/) and the free [GeneralUser GS](https://schristiancollins.com/generaluser.php) SoundFont. It is 96 bpm, so one scene is exactly two bars (5 s) and every cut of the video lands on a downbeat. Each scene has its own groove (EDM drop, trap, funk, night pulse, rock, techno, piano breakdown, second drop, orchestral half-time, finale).

To change it, edit the song and render again (needs `pip install mido`, `fluidsynth`, `ffmpeg` and the SoundFont):

```bash
python music/compose.py --soundfont /path/to/GeneralUser-GS.sf2
```

## Development

```bash
npm test           # unit tests of the analyzer, with synthetic transcripts
npm run typecheck  # TypeScript check of the video
```

Commits follow [Conventional Commits](https://www.conventionalcommits.org/) and versions follow SemVer. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Similar projects

Other people have built Wrapped-style summaries for Claude Code, mostly as terminal reports or share cards: [cc-wrapped](https://github.com/levifig/cc-wrapped), [claude-wrapped](https://pypi.org/project/claude-wrapped/), [claude-code-wrapped](https://pypi.org/project/claude-code-wrapped/). This one focuses on a ready-to-post video with music, in English and Spanish.

## Trademarks
"Claude" and "Claude Code" belong to Anthropic and "Wrapped" to Spotify. This is an independent, unofficial project inspired by the yearly recap format; it copies no Spotify assets.

## License

MIT for the code and the music. The bundled fonts, JetBrains Mono and Unbounded, are under the SIL Open Font License 1.1 (`public/fonts/OFL.txt`, `public/fonts/OFL-Unbounded.txt`). Not affiliated with Anthropic or Spotify.
