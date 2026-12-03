# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/); versions follow [SemVer](https://semver.org/).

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
