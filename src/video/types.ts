// Shape of the JSON produced by src/analyze.mjs and consumed by the video.
export type Persona = { time: "nightOwl" | "earlyBird" | "dayShift" | "allHours"; style: "orchestrator" | "puppeteer" | "shellWizard" | "detective" | "delegator" | "builder" };

export type Stats = {
  year: number | null;
  from: string; // YYYY-MM-DD
  to: string;
  spanDays: number;
  prompts: number;
  sessions: number;
  activeDays: number;
  activeHours: number;
  longestStreak: number;
  busiestDay: { date: string; count: number };
  outputTokens: number;
  cacheReadTokens: number;
  toolCalls: number;
  tools: { name: string; count: number }[];
  models: { name: string; count: number }[];
  hours: number[]; // 24 values, local time
  weekdays: number[]; // Monday first
  words: { word: string; count: number }[];
  polite: number;
  folders: { name: string; count: number }[];
  persona: Persona;
};

export type Lang = "en" | "es";
