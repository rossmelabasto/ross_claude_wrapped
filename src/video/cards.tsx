// Collectible-style cards: used as the finale of the video and as the shareable PNG images (`--cards`).
import React from "react";
import { AbsoluteFill } from "remotion";
import { z } from "zod";
import { charcoal, display, font } from "./theme";
import { useC, WrappedProvider } from "./ctx";
import { Backdrop, Body, Display, fitDisplay, palettes, Sparkle, type Palette } from "./visual";
import type { Lang, Stats } from "./types";

/** A rounded card with a rotated vertical strip, two cards peeking out behind it and sparkles. */
export const CollectCard: React.FC<{ p: Palette; width: number; kicker: string; big: string; bigMax?: number; sub?: string; rows?: [string, string][] }> = ({ p, width, kicker, big, bigMax = 120, sub, rows = [] }) => {
  const { t, stats } = useC();
  const height = Math.round(width * 1.28);
  const strip = Math.round(width * 0.13);
  const ghost = (dx: number, rot: number, o: number): React.CSSProperties => ({ position: "absolute", inset: 0, borderRadius: 48, background: `linear-gradient(160deg, ${p.a}, ${p.b})`, transform: `translateX(${dx}px) rotate(${rot}deg)`, opacity: o, border: "1px solid rgba(255,255,255,0.25)" });
  return (
    <div style={{ position: "relative", width, height }}>
      <div style={ghost(-width * 0.06, -7, 0.55)} />
      <div style={ghost(width * 0.05, 5, 0.75)} />
      <div style={{ position: "absolute", inset: 0, borderRadius: 48, overflow: "hidden", background: `linear-gradient(155deg, ${p.main} 0%, ${p.a} 55%, ${p.b} 100%)`, border: "1px solid rgba(255,255,255,0.45)", boxShadow: "0 30px 80px rgba(0,0,0,0.5)", display: "flex" }}>
        <div style={{ width: strip, background: "rgba(10,10,14,0.88)", display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
          <div style={{ transform: "rotate(-90deg)", whiteSpace: "nowrap", fontFamily: display, fontWeight: 800, fontSize: strip * 0.42, letterSpacing: 4, color: p.main }}>{stats.year ?? "ALL"} {t.cards.wrappedStrip}</div>
        </div>
        <div style={{ flex: 1, padding: `${width * 0.07}px ${width * 0.06}px`, display: "flex", flexDirection: "column", color: "#101014", position: "relative" }}>
          <div style={{ fontFamily: font, fontWeight: 700, fontSize: width * 0.05, letterSpacing: 2, textTransform: "uppercase", opacity: 0.8 }}>{kicker}</div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <div style={{ fontFamily: display, fontWeight: 800, fontSize: fitDisplay(Math.max(...big.split("\n").map((l) => l.length)), bigMax * (width / 760), width * 0.72), lineHeight: 1.02, letterSpacing: -2, whiteSpace: "pre-line" }}>{big}</div>
            {sub && <div style={{ fontFamily: font, fontWeight: 400, fontSize: width * 0.058, marginTop: width * 0.03, lineHeight: 1.3 }}>{sub}</div>}
          </div>
          {rows.map(([a, b]) => (
            <div key={a} style={{ display: "flex", justifyContent: "space-between", gap: 18, whiteSpace: "nowrap", fontFamily: font, fontWeight: 700, fontSize: width * 0.054, padding: `${width * 0.016}px 0`, borderTop: "1px solid rgba(16,16,20,0.25)" }}>
              <span style={{ opacity: 0.75 }}>{a}</span>
              <span>{b}</span>
            </div>
          ))}
          <Sparkle x={width * 0.8} y={width * 0.13} size={width * 0.1} c="#fff" />
          <Sparkle x={width * 0.7} y={width * 0.23} size={width * 0.05} c="#fff" rot={15} />
        </div>
      </div>
    </div>
  );
};

/** "Your coding self": when you work + how you work, with three numbers. */
export const PersonaCard: React.FC<{ p: Palette; width: number }> = ({ p, width }) => {
  const { t, stats, fmt } = useC();
  const a = t.finale.owlLine[stats.persona.time];
  const b = t.finale.styleLine[stats.persona.style];
  return (
    <CollectCard
      p={p}
      width={width}
      kicker={t.finale.kicker}
      big={`${a}\n${b}`}
      bigMax={112}
      sub={t.finale.blurb[stats.persona.time]}
      rows={[[t.cards.stats.messages, fmt(stats.prompts)], [t.cards.stats.hours, fmt(stats.activeHours, 1)], [t.cards.stats.streak, `${stats.longestStreak} ${t.days(stats.longestStreak).split(" ")[1]}`]]}
    />
  );
};

// ---------- share cards ----------
export const cardIds = ["self", "moments", "year", "top-tool", "top-folder", "top-word"] as const;
export type CardId = (typeof cardIds)[number];
export const formats = { story: { width: 1080, height: 1920 }, post: { width: 1080, height: 1350 } } as const;
export type Format = keyof typeof formats;

export const cardSchema = z.object({
  lang: z.enum(["en", "es", "pt", "fr"]),
  card: z.enum(cardIds),
  format: z.enum(["story", "post"]),
  stats: z.any(),
});
export type CardProps = { lang: Lang; card: CardId; format: Format; stats: Stats };

const pick: Record<CardId, keyof typeof palettes> = { self: "lilac", moments: "lime", year: "coral", "top-tool": "sky", "top-folder": "sun", "top-word": "lilac" };

const Body_: React.FC<{ id: CardId; story: boolean; p: Palette }> = ({ id, story, p }) => {
  const { t, stats, fmt } = useC();
  const w = story ? 760 : 640;
  const tool = stats.tools[0];
  const toolShare = tool ? Math.round((tool.count / Math.max(stats.toolCalls, 1)) * 100) : 0;
  const folder = stats.folders[0];
  const folderShare = folder ? Math.round((folder.count / Math.max(stats.prompts, 1)) * 100) : 0;
  const word = stats.words[0];
  switch (id) {
    case "self":
      return <PersonaCard p={p} width={w} />;
    case "top-tool":
      return <CollectCard p={p} width={w} kicker={t.cards.topTool} big={tool?.name ?? "—"} bigMax={110} sub={`${fmt(tool?.count ?? 0)} ${t.tools.unit} · ${toolShare}%`} rows={stats.tools.slice(1, 4).map((x, k): [string, string] => [`${k + 2}. ${x.name}`, fmt(x.count)])} />;
    case "top-folder":
      return <CollectCard p={p} width={w} kicker={t.cards.topFolder} big={folder ? (folder.name === "~" ? t.folders.home : folder.name) : "—"} bigMax={110} sub={`${fmt(folder?.count ?? 0)} ${t.cards.stats.messages.toLowerCase()} · ${folderShare}%`} rows={stats.folders.slice(1, 4).map((x, k): [string, string] => [`${k + 2}. ${x.name === "~" ? t.folders.home : x.name}`, fmt(x.count)])} />;
    case "top-word":
      return <CollectCard p={p} width={w} kicker={t.cards.topWord} big={word?.word ?? "—"} bigMax={120} sub={`×${fmt(word?.count ?? 0)}`} rows={stats.words.slice(1, 4).map((x, k): [string, string] => [`${k + 2}. ${x.word}`, fmt(x.count)])} />;
    case "moments": {
      const rows: [string, string][] = [
        [t.cards.stats.messages, fmt(stats.prompts)],
        [t.cards.stats.hours, fmt(stats.activeHours, 1)],
        [t.cards.stats.streak, `${stats.longestStreak}`],
        [t.cards.stats.actions, fmt(stats.toolCalls)],
        [t.cards.stats.tokens, `${fmt(stats.outputTokens / 1e6, 1)}M`],
      ];
      return (
        <div style={{ width: story ? 900 : 880, background: "rgba(20,20,24,0.66)", border: "1px solid rgba(255,255,255,0.16)", borderRadius: 56, padding: "28px 48px", backdropFilter: "blur(16px)" }}>
          {rows.map(([a, b], k) => (
            <div key={a} style={{ display: "flex", alignItems: "baseline", gap: 26, padding: story ? "30px 0" : "20px 0", borderBottom: k < rows.length - 1 ? "1px solid rgba(255,255,255,0.14)" : "none" }}>
              <Display size={story ? 64 : 52} color={p.main}>{k + 1}</Display>
              <div style={{ flex: 1, fontFamily: font, fontWeight: 700, fontSize: story ? 40 : 34, color: "rgba(255,255,255,0.85)" }}>{a}</div>
              <Display size={story ? 62 : 50} color="#fff" weight={700}>{b}</Display>
            </div>
          ))}
        </div>
      );
    }
    case "year":
      return (
        <div style={{ width: 920 }}>
          <Body size={46}>{t.messages.kicker}</Body>
          <Display size={fitDisplay(fmt(stats.prompts).length + 1, 300)} color={p.main} style={{ marginTop: 16 }}>{fmt(stats.prompts)}</Display>
          <Display size={100} color="#fff" weight={700}>{t.messages.unit}</Display>
          <Body size={42} style={{ marginTop: 50 }}><b style={{ color: "#fff" }}>{fmt(stats.activeHours, 1)}</b> {t.hours.unit} · <b style={{ color: "#fff" }}>{stats.longestStreak}</b> {t.streak.unit}</Body>
          <Body size={42} style={{ marginTop: 14 }}><b style={{ color: "#fff" }}>{fmt(stats.toolCalls)}</b> {t.tools.unit} · <b style={{ color: "#fff" }}>{fmt(stats.outputTokens / 1e6, 1)}M</b> {t.tokens.unit}</Body>
        </div>
      );
  }
};

/** One share image. Rendered with `remotion still` (see the `--cards` option of the CLI). */
export const ShareCard: React.FC<CardProps> = ({ lang, card, format, stats }) => {
  const story = format === "story";
  const p = palettes[pick[card]];
  return (
    <WrappedProvider lang={lang} stats={stats}>
      <AbsoluteFill style={{ background: charcoal }}>
        <Backdrop p={p} v={cardIds.indexOf(card)} />
        <Header card={card} story={story} />
        <div style={{ position: "absolute", inset: 0, padding: story ? "230px 60px 190px" : "170px 50px 130px", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Body_ id={card} story={story} p={p} />
        </div>
        <Footer story={story} />
      </AbsoluteFill>
    </WrappedProvider>
  );
};

const Header: React.FC<{ card: CardId; story: boolean }> = ({ card, story }) => {
  const { t, stats } = useC();
  const title = { self: t.cards.self, moments: t.cards.moments, year: t.cards.year, "top-tool": t.cards.topTool, "top-folder": t.cards.topFolder, "top-word": t.cards.topWord }[card];
  return (
    <div style={{ position: "absolute", top: story ? 110 : 70, left: 64, right: 64 }}>
      <div style={{ fontFamily: font, fontWeight: 700, fontSize: 28, letterSpacing: 4, color: "rgba(255,255,255,0.7)" }}>{t.footer(stats.year)}</div>
      <Display size={story ? 66 : 56} color="#fff" weight={800} style={{ marginTop: 12 }}>{title}</Display>
    </div>
  );
};

const Footer: React.FC<{ story: boolean }> = ({ story }) => {
  const { t } = useC();
  return (
    <div style={{ position: "absolute", bottom: story ? 80 : 44, left: 0, right: 0, textAlign: "center", fontFamily: font, fontSize: 30, color: "rgba(255,255,255,0.7)" }}>
      <div>{t.cards.makeYours}</div>
      <div style={{ marginTop: 8, fontWeight: 700, color: "rgba(255,255,255,0.9)" }}>{t.cards.madeBy}</div>
    </div>
  );
};
