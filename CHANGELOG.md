# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/); versions follow [SemVer](https://semver.org/).

## [0.3.1] - 2026-12-03

### Fixed
- The top-folder card said "messages per folder"; it now reads "534 messages · 35%".

### Added
- `docs/portfolio-handoff.md`: ready-to-paste portfolio entry.

## [0.3.0] - 2026-12-03

### Added
- Website (`site/`, EN/ES, static) at claude-wrapped.rossmel.com: demo video, cards, how it works, install, privacy and FAQ.
- Claude Code skill (`skills/claude-wrapped`) that runs the CLI and never reads your transcripts.
- `--exclude-words a,b` and a printed summary of what will appear on screen before rendering.
- "made by rossmel.com" on the intro, finale and every card.
- Test that forbids network code in the analyzer and the CLI; threat model in SECURITY.md; offline check with `unshare -rn`.

### Changed
- Remotion 4.0.548 and zod 4.6.7 (fixes the zod advisory); CI and docs use `npm ci --ignore-scripts`.

## [0.2.0] - 2026-12-03

### Added
- Share cards: `--cards` / `--cards-only` render six PNG cards (your coding self, top moments, your year, top tool, top folder, word of the year) in story (1080x1920) and post (1080x1350) sizes, in English or Spanish.
- Unbounded (SIL OFL) for headings and big numbers; JetBrains Mono stays for labels and body.

### Changed
- New look inspired by Spotify Wrapped: dark grainy background, blurred iridescent rings and blobs, pastel accent per section, list panels, witty one-liners and a collectible finale card.
- Slower pacing: 96 bpm, 5 s per scene (was 4 s), soft 0.8 s cross-fade between scenes instead of the quick circle wipe, calmer entrance animations. The video is now 57.5 s and the soundtrack was re-rendered to match.
- The `--music` file must now be 57.5 s (1725 frames).

## [0.1.0] - 2026-12-03

### Added
- CLI `claude-wrapped`: reads `~/.claude/projects`, computes the stats locally and renders a 46 s vertical video with Remotion.
- Eleven scenes: messages, active hours, word of the year, favourite hour, streak, tools, models, tokens, folders and a "user type" finale.
- English and Spanish (`--lang`), year / date-range filters, `--stats-only`, `--stats`, `--anon-folders`, `--no-music`, `--music`.
- Original soundtrack (`music/compose.py`): 120 bpm, one groove per scene, every cut on a downbeat.
- Stories-style progress bar with a scene counter.
- Unit tests for the analyzer with synthetic transcripts.
