# Security policy

If you find a vulnerability, please **do not open a public issue**. Report it privately through
[GitHub's private vulnerability reporting](https://github.com/rossmelabasto/ross_claude_wrapped/security/advisories/new).

## Threat model

- **What it reads:** `~/.claude/projects/**/*.jsonl` (read-only). It keeps counts, dates, model/tool names, folder names and single words; never whole prompts.
- **Network:** the analyzer and the CLI contain no network code (a test enforces it). The only download is Chrome for rendering, done by Remotion on first run; pass `--browser /path/to/chromium` and nothing touches the network. You can check it yourself on Linux: `unshare -rn node bin/cli.mjs --cards-only --browser /usr/bin/chromium` renders inside a namespace with no network.
- **Install:** `npm ci --ignore-scripts` works (the lockfile is committed and dependencies are pinned).
- **Known advisory:** `npm audit` reports `ws` (memory exhaustion through unbounded pong replies, GHSA-37g9-w4hg-h9qr), pulled by `@remotion/renderer`, which uses it only as a client to the local Chrome DevTools. It does not listen on the network and there is no fix upstream yet; it will be updated when Remotion ships one. `npm run studio` starts a local preview server on localhost only.
- **Output:** the video and cards show what the CLI prints before rendering. Review it, and use `--anon-folders` / `--exclude-words` before posting.

Please include the steps to reproduce and the impact.

Only the latest version on `main` is supported.
