// Shape of the JSON produced by src/analyze.mjs and consumed by the video.
export type Persona = { time: "nightOwl" | "earlyBird" | "dayShift" | "weekendWarrior" | "allHours"; style: "orchestrator" | "puppeteer" | "shellWizard" | "detective" | "delegator" | "builder" };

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
  inputTokens: number;
  cacheWriteTokens: number;
  /** optional: set by the CLI when you pass --prices (USD, an estimate at the API rates you gave) */
  costEstimate?: number;
  longestSession: { minutes: number; prompts: number };
  days: Record<string, number>; // YYYY-MM-DD -> prompts that day
  partial: boolean; // the history does not reach back to the start of the year
  lowData: boolean; // under 60 days or 150 prompts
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

export type Lang = "en" | "es" | "pt" | "fr";
