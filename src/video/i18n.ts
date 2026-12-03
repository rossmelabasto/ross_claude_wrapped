// All visible text lives here. To add a language: add a key to `text`, and a number locale to `locales`.
import type { Lang, Persona } from "./types";

export const locales: Record<Lang, string> = { en: "en-US", es: "es-BO" };

type Months = string[];
export type Text = {
  days: (n: number) => string;
  intro: { top: (days: number, from: string, to: string) => string; line1: (year: number | null) => string; line2: string; line3: string };
  messages: { kicker: string; unit: string; sessions: string; activeDays: string };
  hours: { kicker: string; unit: string; sleep: (days: string) => string };
  word: { kicker: string; polite: (n: string) => string };
  peak: { kicker: string; owl: (pct: number) => string; am: string; pm: string };
  streak: { kicker: string; unit: string; busiest: string; msgs: string };
  tools: { kicker: string; unit: string };
  models: { kicker: string };
  tokens: { kicker: string; unit: string; novels: string; novelsSub: string; cache: (billions: string) => string };
  folders: { kicker: string; title: string; footnote: string; home: string };
  finale: { kicker: string; owlLine: Record<Persona["time"], string>; styleLine: Record<Persona["style"], string>; blurb: Record<Persona["time"], string>; privacy: string };
  /** One-liners under the big numbers (dry humour, like the original). */
  quip: Record<"messages" | "hours" | "peak" | "streak" | "tools" | "models" | "tokens" | "folders", string>;
  cards: {
    self: string;
    moments: string;
    year: string;
    topTool: string;
    topFolder: string;
    topWord: string;
    stats: { messages: string; hours: string; streak: string; actions: string; tokens: string; folders: string };
    wrappedStrip: string;
    makeYours: string;
    madeBy: string;
  };
  footer: (year: number | null) => string;
  months: Months;
  /** `1 234,5`-style formatting is delegated to Intl; this only picks the 12 h / 24 h hour label. */
  hourLabel: (h: number) => string;
};

const ampm = (h: number, am: string, pm: string) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? am : pm}`;

export const text: Record<Lang, Text> = {
  en: {
    days: (n) => `${n} days`,
    intro: { top: (d, f, t) => `${d} days · ${f} → ${t}`, line1: (y) => (y ? `YOUR ${y}` : "YOUR TIME"), line2: "CLAUDE", line3: "WRAPPED" },
    messages: { kicker: "You wrote", unit: "messages.", sessions: "sessions", activeDays: "active days" },
    hours: { kicker: "Together you worked", unit: "active hours", sleep: (d) => `that's ${d} days straight without sleep` },
    word: { kicker: "Your word of the year", polite: (n) => `you said please / thanks ${n} times` },
    peak: { kicker: "Your favourite hour", owl: (p) => `${p}% of your messages: 8 pm to 5 am`, am: "am", pm: "pm" },
    streak: { kicker: "Your best streak", unit: "days in a row", busiest: "busiest day", msgs: "msgs" },
    tools: { kicker: "Claude did for you", unit: "actions" },
    models: { kicker: "Your go-to model" },
    tokens: { kicker: "Claude wrote", unit: "tokens", novels: "novels", novelsSub: "of 80 thousand words each", cache: (b) => `and read ${b} billion more from cache` },
    folders: { kicker: "Where you spent your time", title: "your top 4", footnote: "messages per folder", home: "~ (home)" },
    finale: {
      kicker: "Your user type is",
      owlLine: { nightOwl: "NIGHT OWL", earlyBird: "EARLY BIRD", dayShift: "DAY SHIFT", allHours: "ALL-HOURS" },
      styleLine: { orchestrator: "ORCHESTRATOR", puppeteer: "PUPPETEER", shellWizard: "SHELL WIZARD", detective: "DETECTIVE", delegator: "DELEGATOR", builder: "BUILDER" },
      blurb: { nightOwl: "the best ideas show up after dark", earlyBird: "shipping before breakfast", dayShift: "nine to five, with feeling", allHours: "no schedule, no problem" },
      privacy: "100% local data · made by rossmel.com",
    },
    quip: {
      messages: "That is a lot of typing. Technically, that's a habit.",
      hours: "Time flies when the terminal is open.",
      peak: "The hour you just can't stop.",
      streak: "Technically, that's a habit.",
      tools: "You said it. Claude did it.",
      models: "Loyal to a favourite, with a few side dishes.",
      tokens: "A lot of words for someone who never sleeps.",
      folders: "Your favourite places to build.",
    },
    cards: {
      self: "Your coding self",
      moments: "Your top moments",
      year: "Your year with Claude",
      topTool: "Your top tool",
      topFolder: "Your top folder",
      topWord: "Your word of the year",
      stats: { messages: "Messages", hours: "Active hours", streak: "Best streak", actions: "Actions", tokens: "Tokens", folders: "Top folder" },
      wrappedStrip: "WRAPPED",
      makeYours: "Make yours: claude-wrapped.rossmel.com",
      madeBy: "made by rossmel.com",
    },
    footer: (y) => (y ? `CLAUDE WRAPPED · ${y}` : "CLAUDE WRAPPED"),
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    hourLabel: (h) => ampm(h, "am", "pm"),
  },
  es: {
    days: (n) => `${n} días`,
    intro: { top: (d, f, t) => `${d} días · ${f} → ${t}`, line1: (y) => (y ? `TU ${y}` : "TU TIEMPO"), line2: "CLAUDE", line3: "WRAPPED" },
    messages: { kicker: "Le escribiste", unit: "mensajes.", sessions: "sesiones", activeDays: "días activos" },
    hours: { kicker: "Trabajaron juntos", unit: "horas activas", sleep: (d) => `eso son ${d} días seguidos sin dormir` },
    word: { kicker: "Tu palabra del año", polite: (n) => `dijiste porfa / gracias ${n} veces` },
    peak: { kicker: "Tu hora favorita", owl: (p) => `${p} % de tus mensajes: de 8 pm a 5 am`, am: "am", pm: "pm" },
    streak: { kicker: "Tu mejor racha", unit: "días seguidos", busiest: "día más intenso", msgs: "msgs" },
    tools: { kicker: "Claude hizo por ti", unit: "acciones" },
    models: { kicker: "Tu modelo de cabecera" },
    tokens: { kicker: "Claude escribió", unit: "tokens", novels: "novelas", novelsSub: "de 80 mil palabras cada una", cache: (b) => `y leyó ${b} mil millones más desde la caché` },
    folders: { kicker: "Dónde pasaste el tiempo", title: "tu top 4", footnote: "mensajes por carpeta", home: "~ (tu casa)" },
    finale: {
      kicker: "Tu tipo de usuario es",
      owlLine: { nightOwl: "NOCTURNO", earlyBird: "MADRUGADOR", dayShift: "DE OFICINA", allHours: "24/7" },
      styleLine: { orchestrator: "ORQUESTADOR", puppeteer: "TITIRITERO", shellWizard: "MAGO DE LA TERMINAL", detective: "DETECTIVE", delegator: "DELEGADOR", builder: "CONSTRUCTOR" },
      blurb: { nightOwl: "las mejores ideas llegan de noche", earlyBird: "entregando antes del desayuno", dayShift: "de nueve a cinco, con ganas", allHours: "sin horario, sin problema" },
      privacy: "datos 100 % locales · hecho por rossmel.com",
    },
    quip: {
      messages: "Es mucho teclear. Técnicamente, eso es un hábito.",
      hours: "El tiempo vuela con la terminal abierta.",
      peak: "La hora en la que no puedes parar.",
      streak: "Técnicamente, eso es un hábito.",
      tools: "Tú lo pediste. Claude lo hizo.",
      models: "Fiel a un favorito, con algunos platos de acompañamiento.",
      tokens: "Muchas palabras para alguien que nunca duerme.",
      folders: "Tus lugares favoritos para construir.",
    },
    cards: {
      self: "Tu yo programador",
      moments: "Tus mejores momentos",
      year: "Tu año con Claude",
      topTool: "Tu herramienta top",
      topFolder: "Tu carpeta top",
      topWord: "Tu palabra del año",
      stats: { messages: "Mensajes", hours: "Horas activas", streak: "Mejor racha", actions: "Acciones", tokens: "Tokens", folders: "Carpeta top" },
      wrappedStrip: "WRAPPED",
      makeYours: "Haz el tuyo: claude-wrapped.rossmel.com",
      madeBy: "hecho por rossmel.com",
    },
    footer: (y) => (y ? `CLAUDE WRAPPED · ${y}` : "CLAUDE WRAPPED"),
    months: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
    hourLabel: (h) => ampm(h, "am", "pm"),
  },
};
