// All visible text lives here. To add a language: add a key to `text`, a number locale to `locales`, allow it in
// bin/cli.mjs and in `Lang` (types.ts). Word-of-the-year stop words for more languages live in src/analyze.mjs.
import type { Lang, Persona } from "./types";

export const locales: Record<Lang, string> = { en: "en-US", es: "es-BO", pt: "pt-BR", fr: "fr-FR" };

type Months = string[];
export type Text = {
  days: (n: number) => string;
  intro: { top: (days: number, from: string, to: string) => string; line1: (year: number | null) => string; since: (date: string) => string; line2: string; line3: string };
  messages: { kicker: string; unit: string; sessions: string; activeDays: string; longest: (time: string) => string };
  hours: { kicker: string; unit: string; sleep: (days: string) => string };
  word: { kicker: string; polite: (n: string) => string };
  week: { kicker: string; unit: string };
  peak: { kicker: string; owl: (pct: number) => string; am: string; pm: string };
  streak: { kicker: string; unit: string; busiest: string; msgs: string; weekday: (name: string) => string };
  tools: { kicker: string; unit: string };
  models: { kicker: string };
  tokens: { kicker: string; unit: string; novels: string; novelsSub: string; cache: (billions: string) => string; cost: (usd: string) => string };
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
  weekdays: string[]; // Monday first
  /** `1 234,5`-style formatting is delegated to Intl; this only picks the 12 h / 24 h hour label. */
  hourLabel: (h: number) => string;
};

const ampm = (h: number, am: string, pm: string) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? am : pm}`;
const h24 = (h: number) => `${h}h`;

export const text: Record<Lang, Text> = {
  en: {
    days: (n) => `${n} days`,
    intro: { top: (d, f, t) => `${d} days · ${f} → ${t}`, line1: (y) => (y ? `YOUR ${y}` : "YOUR TIME"), since: (d) => `SINCE ${d.toUpperCase()}`, line2: "CLAUDE", line3: "WRAPPED" },
    messages: { kicker: "You wrote", unit: "messages.", sessions: "sessions", activeDays: "active days", longest: (t) => `longest session: ${t}` },
    hours: { kicker: "Together you worked", unit: "active hours", sleep: (d) => `that's ${d} days straight without sleep` },
    word: { kicker: "Your word of the year", polite: (n) => `you said please / thanks ${n} times` },
    week: { kicker: "Your busiest weekday", unit: "messages that day" },
    peak: { kicker: "Your favourite hour", owl: (p) => `${p}% of your messages: 8 pm to 5 am`, am: "am", pm: "pm" },
    streak: { kicker: "Your best streak", unit: "days in a row", busiest: "busiest day", msgs: "msgs", weekday: (n) => `busiest weekday: ${n}` },
    tools: { kicker: "Claude did for you", unit: "actions" },
    models: { kicker: "Your go-to model" },
    tokens: { kicker: "Claude wrote", unit: "tokens", novels: "novels", novelsSub: "of 80 thousand words each", cache: (b) => `and read ${b} billion more from cache`, cost: (u) => `at the API prices you gave, that would be about ${u}` },
    folders: { kicker: "Where you spent your time", title: "your top 4", footnote: "messages per folder", home: "~ (home)" },
    finale: {
      kicker: "Your user type is",
      owlLine: { nightOwl: "NIGHT OWL", earlyBird: "EARLY BIRD", dayShift: "DAY SHIFT", weekendWarrior: "WEEKEND WARRIOR", allHours: "ALL-HOURS" },
      styleLine: { orchestrator: "ORCHESTRATOR", puppeteer: "PUPPETEER", shellWizard: "SHELL WIZARD", detective: "DETECTIVE", delegator: "DELEGATOR", builder: "BUILDER" },
      blurb: { nightOwl: "the best ideas show up after dark", earlyBird: "shipping before breakfast", dayShift: "nine to five, with feeling", weekendWarrior: "saturdays are for shipping", allHours: "no schedule, no problem" },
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
    weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    hourLabel: (h) => ampm(h, "am", "pm"),
  },
  es: {
    days: (n) => `${n} días`,
    intro: { top: (d, f, t) => `${d} días · ${f} → ${t}`, line1: (y) => (y ? `TU ${y}` : "TU TIEMPO"), since: (d) => `DESDE ${d.toUpperCase()}`, line2: "CLAUDE", line3: "WRAPPED" },
    messages: { kicker: "Le escribiste", unit: "mensajes.", sessions: "sesiones", activeDays: "días activos", longest: (t) => `sesión más larga: ${t}` },
    hours: { kicker: "Trabajaron juntos", unit: "horas activas", sleep: (d) => `eso son ${d} días seguidos sin dormir` },
    word: { kicker: "Tu palabra del año", polite: (n) => `dijiste porfa / gracias ${n} veces` },
    week: { kicker: "Tu día de la semana más intenso", unit: "mensajes ese día" },
    peak: { kicker: "Tu hora favorita", owl: (p) => `${p} % de tus mensajes: de 8 pm a 5 am`, am: "am", pm: "pm" },
    streak: { kicker: "Tu mejor racha", unit: "días seguidos", busiest: "día más intenso", msgs: "msgs", weekday: (n) => `día de la semana más intenso: ${n}` },
    tools: { kicker: "Claude hizo por ti", unit: "acciones" },
    models: { kicker: "Tu modelo de cabecera" },
    tokens: { kicker: "Claude escribió", unit: "tokens", novels: "novelas", novelsSub: "de 80 mil palabras cada una", cache: (b) => `y leyó ${b} mil millones más desde la caché`, cost: (u) => `con los precios de API que diste, serían unos ${u}` },
    folders: { kicker: "Dónde pasaste el tiempo", title: "tu top 4", footnote: "mensajes por carpeta", home: "~ (tu casa)" },
    finale: {
      kicker: "Tu tipo de usuario es",
      owlLine: { nightOwl: "NOCTURNO", earlyBird: "MADRUGADOR", dayShift: "DE OFICINA", weekendWarrior: "DE FIN DE SEMANA", allHours: "24/7" },
      styleLine: { orchestrator: "ORQUESTADOR", puppeteer: "TITIRITERO", shellWizard: "MAGO DE LA TERMINAL", detective: "DETECTIVE", delegator: "DELEGADOR", builder: "CONSTRUCTOR" },
      blurb: { nightOwl: "las mejores ideas llegan de noche", earlyBird: "entregando antes del desayuno", dayShift: "de nueve a cinco, con ganas", weekendWarrior: "los sábados son para entregar", allHours: "sin horario, sin problema" },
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
    weekdays: ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"],
    hourLabel: (h) => ampm(h, "am", "pm"),
  },
  pt: {
    days: (n) => `${n} dias`,
    intro: { top: (d, f, t) => `${d} dias · ${f} → ${t}`, line1: (y) => (y ? `SEU ${y}` : "SEU TEMPO"), since: (d) => `DESDE ${d.toUpperCase()}`, line2: "CLAUDE", line3: "WRAPPED" },
    messages: { kicker: "Você escreveu", unit: "mensagens.", sessions: "sessões", activeDays: "dias ativos", longest: (t) => `sessão mais longa: ${t}` },
    hours: { kicker: "Vocês trabalharam", unit: "horas ativas", sleep: (d) => `são ${d} dias seguidos sem dormir` },
    word: { kicker: "Sua palavra do ano", polite: (n) => `você disse por favor / obrigado ${n} vezes` },
    week: { kicker: "Seu dia da semana mais intenso", unit: "mensagens nesse dia" },
    peak: { kicker: "Sua hora favorita", owl: (p) => `${p}% das suas mensagens: das 20h às 5h`, am: "h", pm: "h" },
    streak: { kicker: "Sua melhor sequência", unit: "dias seguidos", busiest: "dia mais intenso", msgs: "msgs", weekday: (n) => `dia da semana mais intenso: ${n}` },
    tools: { kicker: "O Claude fez por você", unit: "ações" },
    models: { kicker: "Seu modelo de cabeceira" },
    tokens: { kicker: "O Claude escreveu", unit: "tokens", novels: "romances", novelsSub: "de 80 mil palavras cada", cache: (b) => `e leu mais ${b} bilhões do cache`, cost: (u) => `com os preços de API que você informou, seriam cerca de ${u}` },
    folders: { kicker: "Onde você passou o tempo", title: "seu top 4", footnote: "mensagens por pasta", home: "~ (sua casa)" },
    finale: {
      kicker: "Seu tipo de usuário é",
      owlLine: { nightOwl: "NOTURNO", earlyBird: "MADRUGADOR", dayShift: "EXPEDIENTE", weekendWarrior: "DE FIM DE SEMANA", allHours: "24/7" },
      styleLine: { orchestrator: "ORQUESTRADOR", puppeteer: "MARIONETISTA", shellWizard: "MAGO DO TERMINAL", detective: "DETETIVE", delegator: "DELEGADOR", builder: "CONSTRUTOR" },
      blurb: { nightOwl: "as melhores ideias chegam à noite", earlyBird: "entregando antes do café", dayShift: "das nove às cinco, com vontade", weekendWarrior: "sábado é dia de entregar", allHours: "sem horário, sem problema" },
      privacy: "dados 100% locais · feito por rossmel.com",
    },
    quip: {
      messages: "É muito teclado. Tecnicamente, isso é um hábito.",
      hours: "O tempo voa com o terminal aberto.",
      peak: "A hora em que você não consegue parar.",
      streak: "Tecnicamente, isso é um hábito.",
      tools: "Você pediu. O Claude fez.",
      models: "Fiel a um favorito, com alguns acompanhamentos.",
      tokens: "Muitas palavras para quem nunca dorme.",
      folders: "Seus lugares favoritos para construir.",
    },
    cards: {
      self: "Seu eu programador",
      moments: "Seus melhores momentos",
      year: "Seu ano com o Claude",
      topTool: "Sua ferramenta top",
      topFolder: "Sua pasta top",
      topWord: "Sua palavra do ano",
      stats: { messages: "Mensagens", hours: "Horas ativas", streak: "Melhor sequência", actions: "Ações", tokens: "Tokens", folders: "Pasta top" },
      wrappedStrip: "WRAPPED",
      makeYours: "Faça o seu: claude-wrapped.rossmel.com",
      madeBy: "feito por rossmel.com",
    },
    footer: (y) => (y ? `CLAUDE WRAPPED · ${y}` : "CLAUDE WRAPPED"),
    months: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
    weekdays: ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"],
    hourLabel: h24,
  },
  fr: {
    days: (n) => `${n} jours`,
    intro: { top: (d, f, t) => `${d} jours · ${f} → ${t}`, line1: (y) => (y ? `TON ${y}` : "TON TEMPS"), since: (d) => `DEPUIS ${d.toUpperCase()}`, line2: "CLAUDE", line3: "WRAPPED" },
    messages: { kicker: "Tu as écrit", unit: "messages.", sessions: "sessions", activeDays: "jours actifs", longest: (t) => `session la plus longue : ${t}` },
    hours: { kicker: "Vous avez travaillé", unit: "heures actives", sleep: (d) => `soit ${d} jours d'affilée sans dormir` },
    word: { kicker: "Ton mot de l'année", polite: (n) => `tu as dit s'il te plaît / merci ${n} fois` },
    week: { kicker: "Ton jour de la semaine le plus chargé", unit: "messages ce jour-là" },
    peak: { kicker: "Ton heure préférée", owl: (p) => `${p} % de tes messages : de 20 h à 5 h`, am: "h", pm: "h" },
    streak: { kicker: "Ta meilleure série", unit: "jours d'affilée", busiest: "jour le plus chargé", msgs: "msgs", weekday: (n) => `jour de la semaine le plus chargé : ${n}` },
    tools: { kicker: "Claude a fait pour toi", unit: "actions" },
    models: { kicker: "Ton modèle favori" },
    tokens: { kicker: "Claude a écrit", unit: "tokens", novels: "romans", novelsSub: "de 80 000 mots chacun", cache: (b) => `et lu ${b} milliards de plus depuis le cache`, cost: (u) => `aux prix d'API que tu as donnés, ce serait environ ${u}` },
    folders: { kicker: "Où tu as passé ton temps", title: "ton top 4", footnote: "messages par dossier", home: "~ (maison)" },
    finale: {
      kicker: "Ton type d'utilisateur est",
      owlLine: { nightOwl: "NOCTURNE", earlyBird: "LÈVE-TÔT", dayShift: "9 À 17", weekendWarrior: "DU WEEK-END", allHours: "24/7" },
      styleLine: { orchestrator: "CHEF D'ORCHESTRE", puppeteer: "MARIONNETTISTE", shellWizard: "MAGICIEN DU TERMINAL", detective: "DÉTECTIVE", delegator: "DÉLÉGUEUR", builder: "BÂTISSEUR" },
      blurb: { nightOwl: "les meilleures idées arrivent la nuit", earlyBird: "livrer avant le petit-déjeuner", dayShift: "neuf à cinq, avec envie", weekendWarrior: "le samedi, on livre", allHours: "pas d'horaire, pas de souci" },
      privacy: "données 100 % locales · fait par rossmel.com",
    },
    quip: {
      messages: "Ça fait beaucoup de frappe. Techniquement, c'est une habitude.",
      hours: "Le temps passe vite avec le terminal ouvert.",
      peak: "L'heure où tu ne peux plus t'arrêter.",
      streak: "Techniquement, c'est une habitude.",
      tools: "Tu l'as dit. Claude l'a fait.",
      models: "Fidèle à un favori, avec quelques accompagnements.",
      tokens: "Beaucoup de mots pour quelqu'un qui ne dort jamais.",
      folders: "Tes endroits préférés pour construire.",
    },
    cards: {
      self: "Ton moi développeur",
      moments: "Tes meilleurs moments",
      year: "Ton année avec Claude",
      topTool: "Ton outil n° 1",
      topFolder: "Ton dossier n° 1",
      topWord: "Ton mot de l'année",
      stats: { messages: "Messages", hours: "Heures actives", streak: "Meilleure série", actions: "Actions", tokens: "Tokens", folders: "Dossier n° 1" },
      wrappedStrip: "WRAPPED",
      makeYours: "Fais le tien : claude-wrapped.rossmel.com",
      madeBy: "fait par rossmel.com",
    },
    footer: (y) => (y ? `CLAUDE WRAPPED · ${y}` : "CLAUDE WRAPPED"),
    months: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
    weekdays: ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"],
    hourLabel: h24,
  },
};
