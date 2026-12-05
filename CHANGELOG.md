# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/); versions follow [SemVer](https://semver.org/).

## [0.4.2] - 2026-12-04

### Fixed
- The Spanish page loaded its fonts from `/es/fonts/` (404) and fell back to a system font; font URLs are now absolute.
- Scene titles ("Together you worked", "Claude did for you"...) sit on the same dark pill as the key lines, so they stay readable over the rings.
- The analyzer also honours `turnOrigin` (task notifications and peer messages are not your prompts), as newer Claude Code versions write it.

### Added
- A transcript fixture with the real field layout (invented text) and a test for it: human prompts only, streamed duplicates once, bad lines counted.
- Site: `<main>` landmark and correct image proportions (Lighthouse 100 / 99 / 96 / 100).
- Demo videos in Portuguese and French attached to the release.

## [0.4.1] - 2026-12-04

### Fixed
- Site: assets are cached for one hour and revalidated (they were marked immutable, so returning visitors would have kept old demos); the link-preview image no longer puts the title over the cards.
- Reading time: the one-liners and secondary lines now appear by about two seconds into each scene instead of at the very end, so they stay on screen long enough to read.
- Contrast: key lines (such as "53% of your messages: 8 pm to 5 am") sit on a dark translucent pill instead of directly over the background art; body text has a soft dark halo and the backdrop is darker behind the text.

## [0.4.0] - 2026-12-04

### Added
- Streak scene with a calendar heatmap of every day, the longest run outlined, and your busiest weekday.
- Longest session (active time) on the messages scene.
- Portuguese and French (`--lang pt|fr`); stop words for pt, fr, de and it in "word of the year".
- New persona trait "weekend warrior".
- `--prices in,out,cacheRead,cacheWrite` for an optional, user-supplied cost estimate.
- Warnings in the CLI: short or partial history (with how to raise `cleanupPeriodDays`) and unrecognised or unparseable transcripts.
- Render tests (`npm run test:render`, also in CI): every scene and card with normal, empty and very long data, plus the CLI end to end.
- npm packaging (`files`, `prepublishOnly`); `npx github:rossmelabasto/ross_claude_wrapped` works.
- Site: static pages `/` and `/es/` with hreflang, sitemap, robots, 404, a real terminal capture and accessibility fixes.

### Changed
- The intro says "SINCE <date>" when the history does not cover the whole year (no more "YOUR 2026" for 2 months of data).
- Only human-typed prompts are counted (`origin.kind`, `promptSource`), so automated `claude -p` calls no longer inflate numbers.
- The home folder (`~`) no longer counts as a project when deciding the "orchestrator" persona.
- Empty data no longer renders blank panels: scenes fall back to the busiest weekday or the longest session; no "0.0 days without sleep".
- Larger text on the share cards for phone screens.
- README and skill are explicit that the skill is an instruction, not a technical lock.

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
