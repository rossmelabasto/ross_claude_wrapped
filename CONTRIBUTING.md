# Contributing

Thanks for wanting to improve ross_claude_wrapped! Issues and pull requests are welcome, in English or Spanish.

- `src/analyze.mjs` turns transcripts into numbers (plain Node, no dependencies); `src/video/` is the Remotion video; `bin/cli.mjs` glues them together.
- Run `npm test` (analyzer, synthetic transcripts only) and `npm run typecheck` before opening a PR. The CI runs both.
- Never commit real transcripts, real stats or screenshots of your own numbers: the demo uses invented data in `src/video/demo-stats.json`.
- Adding a language: a key in `src/video/i18n.ts` (`text` and `locales`) and the value in the `--lang` check of `bin/cli.mjs`. Please check long words still fit.
- Changing the soundtrack: keep the grid (120 bpm, 2 bars per scene, 23 bars in total) so cuts stay on the beat, then render with `music/compose.py`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`…) and versions follow SemVer. When you bump the version, change `package.json` and add the entry to `CHANGELOG.md`.
