// Reads Claude Code transcripts (~/.claude/projects/**/*.jsonl) and turns them into the numbers the video shows.
// Everything runs locally and streams the files line by line (a heavy user can have gigabytes of transcripts).
// Nothing from your prompts is kept except single words for the "word of the year" ranking.
import { createReadStream } from "node:fs";
import { readdir } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { createInterface } from "node:readline";

export const ACTIVE_GAP_MS = 30 * 60 * 1000; // pauses longer than this are not "working time"
export const WORDS_PER_PROMPT_CHARS = 700; // only the start of a prompt is counted: pasted logs are not "your words"

// Frequent words in English and Spanish that say nothing about you.
const STOP = new Set(
  `that this with have from they will would there their what about which when your were been them then than some into only also just like more very much make made does doing done here where while after before other these those over under again because should could might must shall being each every both such same still even well back down upon onto within without
  para pero como esta este esto esos esas estos estas porque cuando donde desde hasta entre sobre tambien también todo todos toda todas otro otra otros otras algo alguien nada mismo misma tiene tienen tengo puedo puedes puede hacer haces hace haz hazlo quiero quieres cada cual cuales quien quienes ahora luego entonces solo sólo bien muy mas más menos sido sera será seria sería esta están estoy estamos eran eres somos pues aunque mientras ademas además antes despues después siempre nunca ahi ahí aqui aquí allí así
  dale vale ok okay
  para também mais muito muita pelo pela como isso esse essa esta este aqui então quando onde porque ainda sobre entre depois antes sempre nunca fazer você vocês
  pour avec dans cette sont nous vous ils elles mais comme plus tout tous toute toutes aussi être avoir fait faire très donc alors encore même sans sous chez leur leurs
  nicht eine einen einem einer eines aber auch oder wenn dann dass sind wird werden kann können habe haben mein dein sein ihre ihren noch schon sehr nur wie was wer wo
  anche come che con per una uno gli delle dello della degli sono essere hanno fare molto tutto tutti ancora quando dove perché`.split(/\s+/),
);

const POLITE = /\b(please|pls|plz|thanks|thank you|thx|ty|porfa|porfis|por favor|gracias|merci|danke|obrigad[oa])\b/giu;

/** `claude-opus-5-5-20260101` -> `Opus 5.5` (also handles `claude-3-5-sonnet`). */
export function prettyModel(id) {
  const m = /^claude-(opus|sonnet|haiku|fable)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?$/.exec(id);
  if (m) return `${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}${m[3] ? "." + m[3] : ""}`;
  const old = /^claude-(\d+)(?:-(\d{1,2}))?-(opus|sonnet|haiku)/.exec(id);
  if (old) return `${old[3][0].toUpperCase()}${old[3].slice(1)} ${old[1]}${old[2] ? "." + old[2] : ""}`;
  return id.replace(/^claude-/, "");
}

/** Built-in tools keep their name; MCP tools are grouped by server (`mcp__claude-in-chrome__click` -> `Chrome`). */
export function toolGroup(name) {
  const m = /^mcp__(.+?)__/.exec(name);
  if (!m) return name;
  const server = m[1].replace(/^claude[-_ ]in[-_ ]/, "").replace(/^plugin[-_]/, "");
  const words = server.replace(/[-_]+/g, " ").trim();
  return `${words[0].toUpperCase()}${words.slice(1)} (MCP)`;
}

const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** True for the entries that are really something the person typed. */
function humanText(entry) {
  if (entry.type !== "user" || entry.isSidechain || entry.isMeta || entry.isCompactSummary) return null;
  let c = entry.message?.content;
  if (Array.isArray(c)) c = c.filter((b) => b?.type === "text").map((b) => b.text).join(" ");
  if (typeof c !== "string") return null;
  const t = c.trim();
  // only a human at the keyboard counts, not `claude -p` / the SDK / task notifications
  // newer Claude Code versions say who wrote the entry (origin.kind / turnOrigin) and how (promptSource)
  const origin = entry.origin?.kind ?? entry.turnOrigin;
  if ((origin && origin !== "human") || entry.promptSource === "sdk") return null;
  if (!t || t.startsWith("<") || t.startsWith("[Request interrupted") || t.startsWith("This session is being continued") || t.startsWith("Caveat:")) return null;
  return t;
}

function cleanForWords(text) {
  return text
    .replace(/<pasted_content[\s\S]*?<\/pasted_content[^>]*>/g, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[\w./~-]*\/[\w./~-]+/g, " ") // file paths
    .slice(0, WORDS_PER_PROMPT_CHARS);
}

async function* transcriptFiles(root) {
  let dirs;
  try {
    dirs = await readdir(root, { withFileTypes: true });
  } catch {
    return;
  }
  for (const dir of dirs) {
    if (!dir.isDirectory()) continue;
    const base = join(root, dir.name);
    for (const f of await readdir(base, { withFileTypes: true })) {
      // sub-agent transcripts live in <session>/subagents/ and are not conversations with the person
      if (f.isFile() && f.name.endsWith(".jsonl")) yield join(base, f.name);
    }
  }
}

/**
 * @param {object} opts
 * @param {string} [opts.projectsDir]  default ~/.claude/projects
 * @param {number|null} [opts.year]    calendar year (local time); null = everything
 * @param {string} [opts.since]        YYYY-MM-DD, inclusive
 * @param {string} [opts.until]        YYYY-MM-DD, inclusive
 * @param {boolean} [opts.anonFolders] replace folder names with "project A", "project B"...
 * @param {string[]} [opts.excludeWords] words that must never be shown (client names, anything private)
 */
export async function analyze(opts = {}) {
  const root = opts.projectsDir ?? join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"), "projects");
  const year = opts.year ?? null;
  const inRange = (d, key) => (year === null || d.getFullYear() === year) && (!opts.since || key >= opts.since) && (!opts.until || key <= opts.until);

  const seen = new Set(); // resumed sessions copy their history into a new file: count every entry once
  const stamps = [];
  const sessions = new Set();
  const days = new Map();
  const hours = new Array(24).fill(0);
  const weekdays = new Array(7).fill(0); // Monday = 0
  const words = new Map();
  const folders = new Map();
  const models = new Map();
  const tools = new Map();
  const usage = new Map(); // message id -> max usage seen (a response is written once per content block)
  const toolIds = new Set();
  const sessionStamps = new Map(); // sessionId -> event times, for the longest session
  const sessionPrompts = new Map();
  const dayCounts = new Map();
  const diag = { files: 0, lines: 0, badJson: 0, userEntries: 0, assistantEntries: 0, otherEntries: 0 };
  let prompts = 0;
  let polite = 0;
  const home = homedir();
  const excluded = new Set((opts.excludeWords ?? []).map((w) => w.trim().toLowerCase()).filter(Boolean));

  for await (const file of transcriptFiles(root)) {
    diag.files++;
    const rl = createInterface({ input: createReadStream(file, { encoding: "utf8" }), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line || line.charCodeAt(0) !== 123) continue; // not a JSON object
      diag.lines++;
      let e;
      try {
        e = JSON.parse(line);
      } catch {
        diag.badJson++;
        continue;
      }
      if (e.type === "user") diag.userEntries++;
      else if (e.type === "assistant") diag.assistantEntries++;
      else diag.otherEntries++;
      if (!e.timestamp || e.isSidechain) continue;
      const when = new Date(e.timestamp);
      if (Number.isNaN(when.getTime())) continue;
      const key = dateKey(when);
      if (!inRange(when, key)) continue;

      if (e.type === "assistant") {
        const m = e.message ?? {};
        if (m.id) {
          if (seen.has(m.id)) {
            // same response, another block: only keep the largest usage numbers
          } else {
            seen.add(m.id);
            if (m.model && m.model !== "<synthetic>") models.set(m.model, (models.get(m.model) ?? 0) + 1);
          }
          const u = m.usage ?? {};
          const prev = usage.get(m.id) ?? { out: 0, cache: 0, inp: 0, write: 0 };
          usage.set(m.id, {
            out: Math.max(prev.out, u.output_tokens ?? 0),
            cache: Math.max(prev.cache, u.cache_read_input_tokens ?? 0),
            inp: Math.max(prev.inp, u.input_tokens ?? 0),
            write: Math.max(prev.write, u.cache_creation_input_tokens ?? 0),
          });
        }
        for (const b of Array.isArray(m.content) ? m.content : []) {
          if (b?.type === "tool_use" && b.id && !toolIds.has(b.id)) {
            toolIds.add(b.id);
            const g = toolGroup(b.name);
            tools.set(g, (tools.get(g) ?? 0) + 1);
          }
        }
        stamps.push(when.getTime());
        if (e.sessionId) (sessionStamps.get(e.sessionId) ?? sessionStamps.set(e.sessionId, []).get(e.sessionId)).push(when.getTime());
        continue;
      }

      const text = humanText(e);
      if (text === null) continue;
      if (e.uuid) {
        if (seen.has(e.uuid)) continue;
        seen.add(e.uuid);
      }
      prompts++;
      stamps.push(when.getTime());
      if (e.sessionId) {
        sessions.add(e.sessionId);
        (sessionStamps.get(e.sessionId) ?? sessionStamps.set(e.sessionId, []).get(e.sessionId)).push(when.getTime());
        sessionPrompts.set(e.sessionId, (sessionPrompts.get(e.sessionId) ?? 0) + 1);
      }
      days.set(key, (days.get(key) ?? 0) + 1);
      dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
      hours[when.getHours()]++;
      weekdays[(when.getDay() + 6) % 7]++;
      const cwd = e.cwd ?? "";
      const folder = cwd === home || cwd === "" ? "~" : basename(cwd);
      folders.set(folder, (folders.get(folder) ?? 0) + 1);
      polite += (text.match(POLITE) ?? []).length;
      for (const w of cleanForWords(text).toLowerCase().match(/\p{L}{4,}/gu) ?? []) {
        if (!STOP.has(w) && !excluded.has(w)) words.set(w, (words.get(w) ?? 0) + 1);
      }
    }
  }

  if (prompts === 0) {
    const where = year === null ? "" : ` in ${year}`;
    throw new Error(`No Claude Code prompts found${where} under ${root}`);
  }

  stamps.sort((a, b) => a - b);
  let activeMs = 0;
  for (let i = 1; i < stamps.length; i++) {
    const gap = stamps[i] - stamps[i - 1];
    if (gap < ACTIVE_GAP_MS) activeMs += gap;
  }

  // the longest session by active time (gaps over 30 min do not count)
  let longestSession = { minutes: 0, prompts: 0 };
  for (const [id, ts] of sessionStamps) {
    ts.sort((a, b) => a - b);
    let ms = 0;
    for (let i = 1; i < ts.length; i++) if (ts[i] - ts[i - 1] < ACTIVE_GAP_MS) ms += ts[i] - ts[i - 1];
    if (ms > longestSession.minutes * 60000) longestSession = { minutes: Math.round(ms / 60000), prompts: sessionPrompts.get(id) ?? 0 };
  }

  const dayKeys = [...days.keys()].sort();
  let streak = 0;
  let longest = 0;
  let prev = null;
  for (const k of dayKeys) {
    const t = Date.parse(`${k}T12:00:00Z`);
    streak = prev !== null && Math.round((t - prev) / 86400000) === 1 ? streak + 1 : 1;
    longest = Math.max(longest, streak);
    prev = t;
  }
  const busiest = [...days.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  const spanDays = Math.round((Date.parse(`${dayKeys.at(-1)}T12:00:00Z`) - Date.parse(`${dayKeys[0]}T12:00:00Z`)) / 86400000) + 1;

  const top = (map, n) => [...map.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n);
  const modelList = top(models, 5).map(([id, count]) => ({ name: prettyModel(id), count }));
  // two ids can prettify to the same name (dated snapshots): merge them
  const mergedModels = [...modelList.reduce((m, x) => m.set(x.name, (m.get(x.name) ?? 0) + x.count), new Map())].map(([name, count]) => ({ name, count }));

  let folderList = top(folders, 4).map(([name, count]) => ({ name, count }));
  if (opts.anonFolders) folderList = folderList.map((f, i) => ({ ...f, name: `project ${String.fromCharCode(65 + i)}` }));

  const result = {
    year,
    from: dayKeys[0],
    to: dayKeys.at(-1),
    spanDays,
    prompts,
    sessions: sessions.size,
    activeDays: days.size,
    activeHours: Math.round((activeMs / 3600000) * 10) / 10,
    longestStreak: longest,
    busiestDay: { date: busiest[0], count: busiest[1] },
    outputTokens: [...usage.values()].reduce((a, u) => a + u.out, 0),
    cacheReadTokens: [...usage.values()].reduce((a, u) => a + u.cache, 0),
    inputTokens: [...usage.values()].reduce((a, u) => a + u.inp, 0),
    cacheWriteTokens: [...usage.values()].reduce((a, u) => a + u.write, 0),
    longestSession,
    days: Object.fromEntries([...dayCounts.entries()].sort()),
    // the period is partial when the history does not reach back to the start of the requested year
    partial: year !== null && dayKeys[0] > `${year}-02-01`,
    lowData: spanDays < 60 || prompts < 150,
    toolCalls: toolIds.size,
    tools: top(tools, 5).map(([name, count]) => ({ name, count })),
    models: mergedModels,
    hours,
    weekdays,
    words: top(words, 5).map(([word, count]) => ({ word, count })),
    polite,
    folders: folderList,
  };
  result.persona = persona(result, folders);
  // not part of the stats JSON (non-enumerable): used by the CLI to warn if the transcript format is not recognised
  Object.defineProperty(result, "diagnostics", { value: diag, enumerable: false });
  return result;
}

/** A playful label built from two measured traits: when you work and how you work. Pure function, easy to test. */
export function persona(stats, folders = new Map()) {
  const total = stats.hours.reduce((a, b) => a + b, 0) || 1;
  const share = (hs) => hs.reduce((a, h) => a + stats.hours[h], 0) / total;
  let time = "allHours";
  if (share([20, 21, 22, 23, 0, 1, 2, 3, 4]) >= 0.4) time = "nightOwl";
  else if (share([5, 6, 7, 8, 9]) >= 0.3) time = "earlyBird";
  else if (share([9, 10, 11, 12, 13, 14, 15, 16, 17]) >= 0.5) time = "dayShift";
  const wk = stats.weekdays ?? [];
  const wkTotal = wk.reduce((a, b) => a + b, 0);
  if (time === "allHours" && wkTotal > 0 && (wk[5] + wk[6]) / wkTotal >= 0.4) time = "weekendWarrior";

  // the home folder is a catch-all, not a project: it does not make you an orchestrator
  const busyFolders = [...folders.entries()].filter(([name, n]) => name !== "~" && n >= 5).length;
  const top = stats.tools[0]?.name ?? "";
  let style = "builder";
  if (busyFolders >= 8) style = "orchestrator";
  else if (/\(MCP\)$/.test(top)) style = "puppeteer";
  else if (top === "Bash") style = "shellWizard";
  else if (["Read", "Grep", "Glob"].includes(top)) style = "detective";
  else if (["Task", "Agent"].includes(top)) style = "delegator";
  return { time, style };
}
