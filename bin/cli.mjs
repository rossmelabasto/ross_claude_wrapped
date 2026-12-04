#!/usr/bin/env node
// claude-wrapped: read ~/.claude, compute your stats locally, render the video with Remotion.
import { copyFile, cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { analyze } from "../src/analyze.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));

const HELP = `claude-wrapped ${pkg.version}
Spotify Wrapped-style video of your Claude Code usage. Everything runs on your machine.

Usage: claude-wrapped [options]

  -l, --lang <en|es|pt|fr> language of the video (default: en)
  -y, --year <YYYY>        calendar year to summarise (default: the current year)
      --all                use all your history instead of one year
      --since <YYYY-MM-DD> start date (inclusive)
      --until <YYYY-MM-DD> end date (inclusive)
  -o, --out <file.mp4>     output file (default: ./claude-wrapped-<year>.mp4)
      --stats-only         print the numbers as JSON and exit (no video)
      --stats <file.json>  render from a stats file instead of reading ~/.claude
      --anon-folders       show "project A, B, C..." instead of your folder names
      --exclude-words <a,b> never show these words in "word of the year"
      --prices <in,out,cacheRead,cacheWrite>
                           USD per million tokens: adds an "at API prices that would be about $X" line (an estimate)
      --no-music           render without the soundtrack
      --music <file>       use your own audio file (must be 57.5 s: 1725 frames at 30 fps)
      --cards              also render the share images (PNG, story 9:16 and post 4:5) into <out>-cards/
      --cards-only         render only the share images, no video
      --projects-dir <dir> transcripts folder (default: $CLAUDE_CONFIG_DIR/projects or ~/.claude/projects)
      --browser <path>     use this Chrome/Chromium instead of downloading one
      --concurrency <n>    render threads (default: Remotion's choice; lower it on 16 GB machines)
      --crf <n>            quality, 18 (best) to 30 (smallest). Default 22
  -h, --help
  -v, --version
`;

let args;
try {
  args = parseArgs({
    options: {
      lang: { type: "string", short: "l", default: "en" },
      year: { type: "string", short: "y" },
      all: { type: "boolean" },
      since: { type: "string" },
      until: { type: "string" },
      out: { type: "string", short: "o" },
      "stats-only": { type: "boolean" },
      stats: { type: "string" },
      "anon-folders": { type: "boolean" },
      "exclude-words": { type: "string" },
      prices: { type: "string" },
      "no-music": { type: "boolean" },
      cards: { type: "boolean" },
      "cards-only": { type: "boolean" },
      music: { type: "string" },
      "projects-dir": { type: "string" },
      browser: { type: "string" },
      concurrency: { type: "string" },
      crf: { type: "string", default: "22" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  }).values;
} catch (e) {
  console.error(`${e.message}\n\n${HELP}`);
  process.exit(2);
}
if (args.help) (console.log(HELP), process.exit(0));
if (args.version) (console.log(pkg.version), process.exit(0));
if (!["en", "es", "pt", "fr"].includes(args.lang)) (console.error(`--lang must be en, es, pt or fr (got "${args.lang}")`), process.exit(2));
const prices = args.prices?.split(",").map(Number);
if (args.prices && (prices.length !== 4 || prices.some((n) => !Number.isFinite(n) || n < 0))) (console.error("--prices needs four non-negative numbers: input,output,cacheRead,cacheWrite (USD per million tokens)"), process.exit(2));
if (args.year && args.all) (console.error("--year and --all are mutually exclusive"), process.exit(2));
if (args.year && !/^\d{4}$/.test(args.year)) (console.error("--year must look like 2026"), process.exit(2));

const fail = (msg) => (console.error(`\nerror: ${msg}`), process.exit(1));

// 1. numbers
let stats;
if (args.stats) {
  stats = JSON.parse(await readFile(resolve(args.stats), "utf8"));
} else {
  const year = args.all || args.since || args.until ? null : Number(args.year ?? new Date().getFullYear());
  process.stderr.write(`Reading transcripts${year ? ` from ${year}` : ""}... `);
  try {
    stats = await analyze({ year, since: args.since, until: args.until, projectsDir: args["projects-dir"], anonFolders: args["anon-folders"], excludeWords: args["exclude-words"]?.split(",") });
  } catch (e) {
    fail(e.message);
  }
  process.stderr.write(`${stats.prompts.toLocaleString("en")} messages, ${stats.sessions} sessions, ${stats.activeHours} active hours.\n`);
}
if (prices) {
  const [i, o, cr, cw] = prices;
  stats.costEstimate = Math.round(((stats.inputTokens * i + stats.outputTokens * o + stats.cacheReadTokens * cr + stats.cacheWriteTokens * cw) / 1e6) * 100) / 100;
}

// Honest warnings: the numbers are only as good as the history Claude Code kept and the format it wrote.
{
  const d = stats.diagnostics;
  const warn = (m) => process.stderr.write(`note: ${m}\n`);
  if (d && d.lines > 0 && d.userEntries + d.assistantEntries === 0) warn("no user or assistant entries were recognised: Claude Code may have changed its transcript format. Please open an issue.");
  else if (d && d.lines > 0 && d.badJson / d.lines > 0.05) warn(`${d.badJson} of ${d.lines} transcript lines could not be parsed; the numbers may be too low.`);
  if (stats.partial) warn(`your history starts on ${stats.from}, so the video says "since" that date instead of showing the whole year.`);
  if (stats.lowData) warn(`only ${stats.spanDays} days and ${stats.prompts} prompts found. Claude Code deletes old transcripts after a while (cleanupPeriodDays in ~/.claude/settings.json); raise it to keep more history for next time.`);
}

if (args["stats-only"]) (console.log(JSON.stringify(stats, null, 2)), process.exit(0));

// What will be visible on screen: printed every time so nothing is a surprise before you post it.
{
  const list = (xs) => xs.join(", ") || "-";
  process.stderr.write(
    [
      "",
      "Will appear on screen (nothing else from your transcripts is used):",
      `  words    ${list(stats.words.map((w) => w.word))}`,
      `  folders  ${list(stats.folders.map((f) => f.name))}`,
      `  tools    ${list(stats.tools.map((x) => x.name))}`,
      `  models   ${list(stats.models.map((m) => m.name))}`,
      "  Hide a word with --exclude-words a,b and folder names with --anon-folders, then render again.",
      "",
    ].join("\n"),
  );
}

// 2. video
const out = resolve(args.out ?? `claude-wrapped-${stats.year ?? "all-time"}.mp4`);
const { bundle } = await import("@remotion/bundler");
const { ensureBrowser, renderMedia, renderStill, selectComposition } = await import("@remotion/renderer");

// a throwaway public/ so --music can swap the track without touching the repo
const tmp = await mkdtemp(join(tmpdir(), "claude-wrapped-"));
const publicDir = join(tmp, "public");
await cp(join(root, "public"), publicDir, { recursive: true });
if (args.music) {
  if (!existsSync(args.music)) fail(`music file not found: ${args.music}`);
  await copyFile(resolve(args.music), join(publicDir, "music.mp3"));
}

let serveUrl;
try {
  if (!args.browser) {
    process.stderr.write("Checking Chrome for rendering (downloaded once)...\n");
    await ensureBrowser();
  }
  process.stderr.write("Bundling the video...\n");
  serveUrl = await bundle({ entryPoint: join(root, "src/video/index.ts"), publicDir });
  const inputProps = { lang: args.lang, music: !args["no-music"], stats };
  const browserExecutable = args.browser ?? null;
  const browserOpts = { browserExecutable };
  if (args.cards || args["cards-only"]) {
    const dir = out.replace(/\.mp4$/i, "") + "-cards";
    await mkdir(dir, { recursive: true });
    const ids = ["self", "moments", "year", "top-tool", "top-folder", "top-word"];
    for (const format of ["story", "post"]) {
      for (const card of ids) {
        const props = { lang: args.lang, card, format, stats };
        const composition = await selectComposition({ serveUrl, id: "ShareCard", inputProps: props, ...browserOpts });
        await renderStill({ composition, serveUrl, output: join(dir, `${card}-${format}.png`), inputProps: props, ...browserOpts });
        process.stderr.write(`\rCards: ${card}-${format}.png      `);
      }
    }
    process.stderr.write(`\nDone: ${dir}/\n`);
  }
  // process.exit here would skip the `finally` that deletes the ~275 MB bundle, so the video step is just skipped
  const composition = args["cards-only"] ? null : await selectComposition({ serveUrl, id: "ClaudeWrapped", inputProps, browserExecutable });
  let last = -1;
  if (composition) await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: out,
    inputProps,
    crf: Number(args.crf),
    browserExecutable,
    concurrency: args.concurrency ? Number(args.concurrency) : null,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 100);
      if (pct !== last && pct % 5 === 0) (process.stderr.write(`\rRendering ${pct}%`), (last = pct));
    },
  });
  if (composition) process.stderr.write(`\nDone: ${out}\n`);
} catch (e) {
  fail(e.message ?? String(e));
} finally {
  await rm(tmp, { recursive: true, force: true });
  if (serveUrl) await rm(serveUrl, { recursive: true, force: true }); // the bundle is ~275 MB in the OS temp dir
}
