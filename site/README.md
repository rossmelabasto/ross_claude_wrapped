# Website

Static site (no build) for claude-wrapped.rossmel.com. EN/ES toggle, demo video and cards in `assets/` (invented demo numbers).

Deploy to Cloudflare Pages (free), **from the repo root** so no unrelated `functions/` folder is picked up:

```bash
wrangler pages deploy site --project-name ross-claude-wrapped --branch main
```

To refresh the assets, render the demos (`node bin/cli.mjs --stats src/video/demo-stats.json --cards ...`), then shrink them with ffmpeg / ImageMagick (see git history of this folder).
