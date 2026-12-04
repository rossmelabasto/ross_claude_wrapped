// Render smoke tests (slow, needs Chrome): `npm run test:render`.
// They bundle the video once and render stills of every scene and card with normal AND extreme data,
// so a crash, a blank image or a broken layout contract shows up before a release.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { ensureBrowser, renderStill, selectComposition } from "@remotion/renderer";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const SCENE = 150;
const PRE = 24;
const demo = JSON.parse(await readFile(join(root, "src/video/demo-stats.json"), "utf8"));
// a one-day history with nothing in it: the fallbacks must kick in, not crash
const edge = {
  ...demo,
  prompts: 3, sessions: 1, activeDays: 1, activeHours: 0.1, longestStreak: 1, spanDays: 1, toolCalls: 0, tools: [], models: [], words: [], polite: 0,
  folders: [], outputTokens: 0, cacheReadTokens: 0, days: { [demo.from]: 3 }, partial: true, lowData: true, longestSession: { minutes: 22, prompts: 3 },
  hours: Array(24).fill(0), weekdays: [0, 0, 3, 0, 0, 0, 0], busiestDay: { date: demo.from, count: 3 },
};
// very long names: nothing may overflow the 1080 px canvas (checked by the layout fitting, and by the images being produced)
const long = { ...demo, folders: [{ name: "a-very-long-client-project-folder-name-2026", count: 90 }, ...demo.folders.slice(1)], words: [{ word: "internationalization", count: 50 }, ...demo.words.slice(1)] };

const png = async (file) => {
  const b = await readFile(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), bytes: b.length };
};

let serveUrl, tmp, browserExecutable;
before(async () => {
  browserExecutable = process.env.CHROME_PATH ?? ["/usr/bin/chromium", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable"].find(existsSync) ?? null;
  if (!browserExecutable) await ensureBrowser();
  tmp = await mkdtemp(join(tmpdir(), "wrapped-render-"));
  serveUrl = await bundle({ entryPoint: join(root, "src/video/index.ts"), publicDir: join(root, "public") });
});
after(async () => {
  if (tmp) await rm(tmp, { recursive: true, force: true });
  if (serveUrl) await rm(serveUrl, { recursive: true, force: true });
});

const still = async (id, props, frame, name) => {
  const composition = await selectComposition({ serveUrl, id, inputProps: props, browserExecutable });
  const output = join(tmp, `${name}.png`);
  await renderStill({ composition, serveUrl, output, inputProps: props, frame, browserExecutable });
  return { composition, ...(await png(output)) };
};

describe("video scenes", () => {
  for (const [label, stats] of [["demo", demo], ["edge", edge], ["long names", long]]) {
    for (const lang of ["en", "es", "pt", "fr"]) {
      if (label !== "demo" && lang !== "en" && lang !== "pt") continue;
      it(`renders all 11 scenes: ${label}, ${lang}`, async () => {
        for (let i = 0; i < 11; i++) {
          const frame = i === 0 ? 100 : i * SCENE - PRE + 24 + 90; // well after the cross-fade, content on screen
          const r = await still("ClaudeWrapped", { lang, music: false, stats }, frame, `${label}-${lang}-${i}`);
          assert.equal(r.w, 1080);
          assert.equal(r.h, 1920);
          assert.ok(r.bytes > 30_000, `scene ${i} (${label}/${lang}) looks blank: ${r.bytes} bytes`);
        }
      });
    }
  }
});

describe("share cards", () => {
  for (const [label, stats] of [["demo", demo], ["edge", edge]]) {
    it(`renders 6 cards x 2 formats: ${label}`, async () => {
      for (const card of ["self", "moments", "year", "top-tool", "top-folder", "top-word"]) {
        for (const [format, w, h] of [["story", 1080, 1920], ["post", 1080, 1350]]) {
          const r = await still("ShareCard", { lang: "en", card, format, stats }, 0, `${label}-${card}-${format}`);
          assert.equal(r.w, w);
          assert.equal(r.h, h);
          assert.ok(r.bytes > 30_000, `${card}-${format} looks blank`);
        }
      }
    });
  }
});

describe("cli", () => {
  const cli = (args) => execFileSync("node", [join(root, "bin/cli.mjs"), ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  it("rejects bad options with exit code 2", () => {
    for (const args of [["--lang", "xx"], ["--year", "26"], ["--prices", "1,2"]]) {
      assert.throws(() => cli(args), (e) => e.status === 2, args.join(" "));
    }
  });
  it("prints stats without rendering", () => {
    const out = cli(["--stats", join(root, "src/video/demo-stats.json"), "--stats-only", "--prices", "1,5,0.1,1.25"]);
    const s = JSON.parse(out);
    assert.equal(s.prompts, demo.prompts);
    assert.equal(typeof s.costEstimate, "number");
  });
  it("renders the cards end to end", async () => {
    const out = join(tmp, "cli.mp4");
    const args = ["--stats", join(root, "src/video/demo-stats.json"), "--cards-only", "-o", out];
    if (browserExecutable) args.push("--browser", browserExecutable);
    cli(args);
    const f = await stat(join(tmp, "cli-cards", "self-story.png"));
    assert.ok(f.size > 30_000);
  });
});
