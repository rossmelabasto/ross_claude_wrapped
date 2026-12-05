// Run with: npm test. Builds synthetic Claude Code transcripts in a temp dir: no real data is ever used.
process.env.TZ = "UTC"; // hours and day buckets are local time; pin it so the tests are deterministic

import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { analyze, persona, prettyModel, toolGroup } from "../src/analyze.mjs";

const user = (uuid, ts, content, extra = {}) => ({ type: "user", uuid, timestamp: ts, sessionId: "s1", cwd: "/work/api", message: { role: "user", content }, ...extra });
const assistant = (id, ts, model, content, usage = {}) => ({ type: "assistant", timestamp: ts, sessionId: "s1", message: { id, model, content, usage } });
const jsonl = (rows) => rows.map((r) => JSON.stringify(r)).join("\n") + "\n";

let dir;
before(async () => {
  dir = await mkdtemp(join(tmpdir(), "wrapped-test-"));
  await mkdir(join(dir, "-work-api"), { recursive: true });
  await mkdir(join(dir, "-work-web"), { recursive: true });
  await writeFile(
    join(dir, "-work-api", "a.jsonl"),
    jsonl([
      user("u1", "2026-03-01T22:00:00Z", "please add tests for the parser, thanks"),
      assistant("m1", "2026-03-01T22:01:00Z", "claude-opus-5-5", [{ type: "tool_use", id: "t1", name: "Bash" }], { output_tokens: 10, cache_read_input_tokens: 100 }),
      // same API response written again as a second content block: must not be counted twice
      assistant("m1", "2026-03-01T22:01:00Z", "claude-opus-5-5", [{ type: "tool_use", id: "t2", name: "mcp__claude-in-chrome__navigate" }], { output_tokens: 50, cache_read_input_tokens: 100 }),
      user("u2", "2026-03-02T01:00:00Z", [{ type: "text", text: "parser parser parser" }]),
      user("u3", "2026-03-02T01:00:30Z", "<system-reminder>injected</system-reminder>"), // not typed by a person
      user("u4", "2026-03-02T01:00:40Z", "This session is being continued from a previous conversation"),
      user("u5", "2026-03-02T01:00:50Z", "summary of the earlier chat", { isCompactSummary: true }),
      user("u6", "2026-03-02T01:00:55Z", "from a sub-agent", { isSidechain: true }),
      user("u7", "2026-03-02T01:01:00Z", "tool output", { isMeta: true }),
      user("u8", "2026-03-03T10:00:00Z", "look at this ```const bigword = needleword;``` and /home/me/secretpath/file.ts"),
      assistant("m2", "2026-03-03T10:01:00Z", "claude-sonnet-5-5", [{ type: "text", text: "ok" }]),
      assistant("m3", "2026-03-03T10:02:00Z", "<synthetic>", [{ type: "text", text: "x" }]),
      user("old", "2025-12-31T23:59:00Z", "last year's message"),
      // newer Claude Code versions say who wrote an entry: only a human at the keyboard counts
      user("h1", "2026-03-05T12:00:00Z", "typed by a person", { origin: { kind: "human" }, promptSource: "typed" }),
      user("a1", "2026-03-05T12:01:00Z", "sent through the sdk", { origin: { kind: "human" }, promptSource: "sdk" }),
      user("a2", "2026-03-05T12:02:00Z", "task finished", { origin: { kind: "task-notification" }, promptSource: "system" }),
    ]),
  );
  // a resumed session copies the history of a.jsonl into a new file: u1 and u2 must not count twice
  await writeFile(
    join(dir, "-work-web", "b.jsonl"),
    jsonl([user("u1", "2026-03-01T22:00:00Z", "please add tests for the parser, thanks", { cwd: "/work/web" }), user("u9", "2026-03-04T09:00:00Z", "gracias, deploy it", { cwd: "/work/web", sessionId: "s2" })]),
  );
});
after(() => rm(dir, { recursive: true, force: true }));

describe("analyze", () => {
  it("counts only what a person typed, once, within the year", async () => {
    const s = await analyze({ projectsDir: dir, year: 2026 });
    assert.equal(s.prompts, 5); // u1, u2, u8, u9, h1 (the sdk and task-notification entries do not count)
    assert.equal(s.sessions, 2);
    assert.equal(s.activeDays, 5);
    assert.equal(s.from, "2026-03-01");
    assert.equal(s.to, "2026-03-05");
  });

  it("keeps all history with year = null", async () => {
    const s = await analyze({ projectsDir: dir, year: null });
    assert.equal(s.prompts, 6);
    assert.equal(s.from, "2025-12-31");
  });

  it("honours since/until", async () => {
    const s = await analyze({ projectsDir: dir, year: null, since: "2026-03-02", until: "2026-03-03" });
    assert.equal(s.prompts, 2);
  });

  it("counts every tool call but each response once, and groups MCP servers", async () => {
    const s = await analyze({ projectsDir: dir, year: 2026 });
    assert.equal(s.toolCalls, 2);
    assert.deepEqual(s.tools.map((t) => t.name).sort(), ["Bash", "Chrome (MCP)"]);
    assert.equal(s.outputTokens, 50); // the largest usage of the duplicated response
    assert.equal(s.cacheReadTokens, 100);
  });

  it("ignores synthetic models and prettifies names", async () => {
    const s = await analyze({ projectsDir: dir, year: 2026 });
    assert.deepEqual(s.models, [{ name: "Opus 5.5", count: 1 }, { name: "Sonnet 5.5", count: 1 }]);
  });

  it("builds hour and weekday histograms in local time", async () => {
    const s = await analyze({ projectsDir: dir, year: 2026 });
    assert.equal(s.hours[22], 1);
    assert.equal(s.hours[1], 1);
    assert.equal(s.hours.reduce((a, b) => a + b, 0), s.prompts);
    assert.equal(s.weekdays[6], 1); // 2026-03-01 is a Sunday
  });

  it("finds the longest streak and the busiest day", async () => {
    const s = await analyze({ projectsDir: dir, year: 2026 });
    assert.equal(s.longestStreak, 5);
    assert.equal(s.busiestDay.count, 1);
  });

  it("counts active time only across short gaps", async () => {
    const s = await analyze({ projectsDir: dir, year: 2026 });
    // 22:00 -> 22:01, 10:00 -> 10:01 -> 10:02: 3 active minutes (0.05 h, rounded to 0.1); the hours-long gaps do not count
    assert.equal(s.activeHours, 0.1);
  });

  it("ranks words from your own text, not from pasted code or paths", async () => {
    const s = await analyze({ projectsDir: dir, year: 2026 });
    assert.equal(s.words[0].word, "parser");
    const all = s.words.map((w) => w.word);
    assert.ok(!all.includes("needleword") && !all.includes("secretpath"));
  });

  it("counts politeness in English and Spanish", async () => {
    const s = await analyze({ projectsDir: dir, year: 2026 });
    assert.equal(s.polite, 3); // please, thanks, gracias
  });

  it("uses folder names, and can anonymise them", async () => {
    const s = await analyze({ projectsDir: dir, year: 2026 });
    assert.deepEqual(s.folders.map((f) => f.name).sort(), ["api", "web"]);
    const a = await analyze({ projectsDir: dir, year: 2026, anonFolders: true });
    assert.ok(a.folders.every((f) => /^project [A-D]$/.test(f.name)));
  });

  it("never shows excluded words", async () => {
    const s = await analyze({ projectsDir: dir, year: 2026, excludeWords: ["Parser"] });
    assert.ok(!s.words.some((w) => w.word === "parser"));
  });

  it("flags a partial period and little data, and counts days, tokens and the longest session", async () => {
    const s = await analyze({ projectsDir: dir, year: 2026 });
    assert.equal(s.partial, true); // history starts in March, not January
    assert.equal(s.lowData, true);
    assert.equal(s.days["2026-03-01"], 1);
    assert.equal(Object.values(s.days).reduce((a, b) => a + b, 0), s.prompts);
    assert.equal(typeof s.inputTokens, "number");
    assert.equal(s.longestSession.minutes, 3); // session s1: 1 min on 03-01 + 2 min on 03-03; the hours-long gaps do not count
  });

  it("reports diagnostics outside the stats JSON, so a format change does not go unnoticed", async () => {
    const s = await analyze({ projectsDir: dir, year: 2026 });
    assert.ok(s.diagnostics.lines > 0 && s.diagnostics.userEntries > 0 && s.diagnostics.assistantEntries > 0);
    assert.ok(!("diagnostics" in JSON.parse(JSON.stringify(s))));
  });

  it("fails clearly when there is nothing to summarise", async () => {
    await assert.rejects(analyze({ projectsDir: dir, year: 1999 }), /No Claude Code prompts found in 1999/);
    await assert.rejects(analyze({ projectsDir: join(dir, "missing"), year: null }), /No Claude Code prompts/);
  });
});

describe("privacy", () => {
  it("the analyzer and the CLI contain no network code (Chrome is fetched by Remotion only if you do not pass --browser)", async () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), "..");
    for (const f of ["src/analyze.mjs", "bin/cli.mjs"]) {
      const code = await readFile(join(root, f), "utf8");
      assert.ok(!/\bfetch\(|node:https?|node:net|node:dgram|XMLHttpRequest|WebSocket/.test(code), `${f} must not use the network`);
    }
  });
});

describe("helpers", () => {
  it("prettyModel", () => {
    assert.equal(prettyModel("claude-opus-5-5"), "Opus 5.5");
    assert.equal(prettyModel("claude-sonnet-5"), "Sonnet 5");
    assert.equal(prettyModel("claude-haiku-5-5-20260101"), "Haiku 5.5");
    assert.equal(prettyModel("claude-3-5-sonnet-20241022"), "Sonnet 3.5");
    assert.equal(prettyModel("something-else"), "something-else");
  });

  it("toolGroup", () => {
    assert.equal(toolGroup("Bash"), "Bash");
    assert.equal(toolGroup("mcp__claude-in-chrome__computer"), "Chrome (MCP)");
    assert.equal(toolGroup("mcp__github__create_issue"), "Github (MCP)");
  });

  it("persona", () => {
    const hours = (h) => Array.from({ length: 24 }, (_, i) => (h.includes(i) ? 10 : 0));
    const base = { tools: [{ name: "Bash", count: 1 }] };
    assert.deepEqual(persona({ ...base, hours: hours([22, 23, 0]) }), { time: "nightOwl", style: "shellWizard" });
    assert.equal(persona({ ...base, hours: hours([6, 7, 8]) }).time, "earlyBird");
    assert.equal(persona({ ...base, hours: hours([10, 11, 14]) }).time, "dayShift");
    assert.equal(persona({ ...base, hours: hours([0, 5, 10, 15, 18]) }).time, "allHours");
    const many = new Map(Array.from({ length: 9 }, (_, i) => [`p${i}`, 6]));
    assert.equal(persona({ ...base, hours: hours([10]) }, many).style, "orchestrator");
    // the home folder is a catch-all, not a project
    const home = new Map([["~", 900], ...Array.from({ length: 3 }, (_, i) => [`p${i}`, 6])]);
    assert.equal(persona({ ...base, hours: hours([10]) }, home).style, "shellWizard");
    assert.equal(persona({ ...base, hours: hours([0, 5, 10, 15, 18]), weekdays: [1, 1, 1, 1, 1, 6, 6] }).time, "weekendWarrior");
  });

  it("the demo stats have exactly the fields the analyzer produces", async () => {
    const demo = JSON.parse(await readFile(join(dirname(fileURLToPath(import.meta.url)), "../src/video/demo-stats.json"), "utf8"));
    const real = await analyze({ projectsDir: dir, year: 2026 });
    assert.deepEqual(Object.keys(demo).sort(), Object.keys(real).sort());
  });
});

// A transcript shaped like the ones current Claude Code writes (same fields, invented text and paths).
describe("real-shaped transcript fixture", () => {
  it("counts only human prompts, each assistant message once, and ignores unknown lines", async () => {
    const { mkdtemp, mkdir, copyFile, rm } = await import("node:fs/promises");
    const { tmpdir } = await import("node:os");
    const { join, dirname } = await import("node:path");
    const { fileURLToPath } = await import("node:url");
    const tmp = await mkdtemp(join(tmpdir(), "wrapped-fixture-"));
    try {
      await mkdir(join(tmp, "-home-someone-code-demo-app"));
      await copyFile(join(dirname(fileURLToPath(import.meta.url)), "fixtures/real-shape.jsonl"), join(tmp, "-home-someone-code-demo-app", "s.jsonl"));
      const s = await analyze({ projectsDir: tmp, year: 2026 });
      assert.equal(s.prompts, 3); // typed, queued and the old-format one; sdk, task-notification and isMeta are out
      assert.equal(s.toolCalls, 3); // Read, Edit and Bash; the streamed duplicate counts once
      assert.deepEqual(s.models.map((m) => m.count), [2]);
      assert.equal(s.outputTokens, 800);
      assert.equal(s.diagnostics.badJson, 1);
    } finally {
      await rm(tmp, { recursive: true, force: true });
    }
  });
});
