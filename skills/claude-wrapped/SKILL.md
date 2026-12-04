---
name: claude-wrapped
description: Make the user's "Claude Wrapped" (a Spotify Wrapped-style video and share cards of their Claude Code usage), 100% locally. Use when the user asks for their Claude Code wrapped, year in review, usage recap, or share cards of their Claude usage.
---

# Claude Wrapped

Runs the local `claude-wrapped` CLI (this repository). It counts the user's Claude Code transcripts on their own machine and renders a video and PNG cards with Remotion. Nothing is uploaded.

## Rules (privacy first)

1. **Never open, read, grep or summarise files in `~/.claude/projects`.** Only the CLI reads them. The numbers reach you only through the CLI output.
2. Do not send any output of this tool to any network service, chat, or file outside the folder the user chose.
3. Before rendering, always show the user what will appear on screen (the CLI prints it: words, folders, tools, models) and ask whether to hide anything with `--exclude-words a,b` or `--anon-folders`. If they plan to post publicly, suggest `--anon-folders`.

## Steps

1. Find the project: if `claude-wrapped` is not installed, ask where to put it and run `git clone https://github.com/rossmelabasto/ross_claude_wrapped && cd ross_claude_wrapped && npm ci --ignore-scripts`.
2. Preview the numbers (no video): `node bin/cli.mjs --stats-only` (add `--year YYYY`, `--all` or `--since/--until` if asked). Show only the on-screen summary, not raw prompts.
3. Ask: language (`--lang en|es|pt|fr`), music on/off, anonymise folders, words to exclude.
4. Render: `node bin/cli.mjs --cards --lang <lang> [--anon-folders] [--exclude-words ...] -o <file>.mp4`. The first run downloads Chrome (~100 MB); with `--browser /path/to/chromium` there is no network at all. Use `--concurrency 3` on 16 GB machines. A render takes about two minutes.
5. Report where the `.mp4` and the `<name>-cards/` folder are, and that the numbers are counted locally.

## Notes

- `--cards-only` renders just the 12 share images (fast).
- Active hours ignore pauses over 30 minutes; "novels" is a joke formula (tokens × 0.75 / 80 000 words).
- Remotion is free for individuals and small teams; companies above its threshold need a Remotion license (see remotion.pro).
