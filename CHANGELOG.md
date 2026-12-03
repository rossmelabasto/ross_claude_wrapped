# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/); versions follow [SemVer](https://semver.org/).

## [0.1.0] - 2026-12-03

### Added
- CLI `claude-wrapped`: reads `~/.claude/projects`, computes the stats locally and renders a 46 s vertical video with Remotion.
- Eleven scenes: messages, active hours, word of the year, favourite hour, streak, tools, models, tokens, folders and a "user type" finale.
- English and Spanish (`--lang`), year / date-range filters, `--stats-only`, `--stats`, `--anon-folders`, `--no-music`, `--music`.
- Original soundtrack (`music/compose.py`): 120 bpm, one groove per scene, every cut on a downbeat.
- Stories-style progress bar with a scene counter.
- Unit tests for the analyzer with synthetic transcripts.
