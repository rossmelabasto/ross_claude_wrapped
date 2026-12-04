// Claude Wrapped (1080x1920, 30 fps, 57.5 s): a Wrapped-style recap of your Claude Code usage.
// Eleven scenes on a dark grainy background with blurred iridescent shapes. Scene N covers bars 2N and 2N+1 of
// public/music.mp3: it fades in over PRE frames so it is fully visible on the downbeat, and its content animates
// from that beat (a nested <Sequence> shifts the clock).
import React from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { z } from "zod";
import { font, LAST_SCENE, PRE, SCENE, SCENES } from "./theme";
import { dateLabel, useC, WrappedProvider } from "./ctx";
import { Backdrop, Body, Display, fitDisplay, palettes, Sparkle, type Palette } from "./visual";
import { Heatmap } from "./heatmap";
import { PersonaCard } from "./cards";
import type { Lang, Stats } from "./types";

export const wrappedSchema = z.object({
  lang: z.enum(["en", "es", "pt", "fr"]),
  music: z.boolean(),
  stats: z.any(),
});
export type WrappedProps = { lang: Lang; music: boolean; stats: Stats };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const sceneStart = (i: number) => (i === 0 ? 0 : i * SCENE - PRE);
const sceneLength = (i: number) => (i === SCENES - 1 ? LAST_SCENE : SCENE);

// ---------- building blocks ----------
/** Fades and rises into place with a soft spring (no bounce: calmer than v0.1); `d` = delay in frames. */
const Pop: React.FC<{ d?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ d = 0, children, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Late delays are compressed: the next scene starts covering this one at frame ~126, and a one-liner needs
  // ~2.5 s on screen, so everything must be in by ~frame 55 (d=132 -> 52, d=90 -> 39, d=30 -> 21).
  const eff = d <= 30 ? d * 0.7 : 21 + (d - 30) * 0.3;
  const s = spring({ frame: frame - eff, fps, config: { damping: 24, stiffness: 130, mass: 1 } });
  return <div style={{ opacity: Math.min(1, s * 1.5), transform: `translateY(${(1 - s) * 60}px)`, ...style }}>{children}</div>;
};

/** Number that counts up from 0 with an ease-out. */
const Count: React.FC<{ to: number; dec?: number; d?: number; dur?: number }> = ({ to, dec = 0, d = 8, dur = 60 }) => {
  const frame = useCurrentFrame();
  const { fmt } = useC();
  const v = interpolate(frame, [d, d + dur], [0, to], { ...clamp, easing: Easing.out(Easing.cubic) });
  return <>{fmt(v, dec)}</>;
};

/** 412 -> "6h 52m" */
const duration = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, "0")}m`);

const B: React.FC<{ children: React.ReactNode; c?: string }> = ({ children, c = "#fff" }) => <b style={{ fontWeight: 800, color: c }}>{children}</b>;

/** Stories-style progress bar: one rounded segment per scene, the current one fills with the scene's own clock. */
const Progress: React.FC<{ i: number; p: number }> = ({ i, p }) => (
  <div style={{ position: "absolute", top: 70, left: 56, right: 56, display: "flex", gap: 8 }}>
    {Array.from({ length: SCENES }).map((_, k) => {
      const w = k < i ? 1 : k === i ? p : 0;
      return (
        <div key={k} style={{ flex: 1, height: 8, borderRadius: 4, position: "relative", overflow: "hidden", background: "rgba(255,255,255,0.22)" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${w * 100}%`, background: "#fff", borderRadius: 4 }} />
        </div>
      );
    })}
  </div>
);

/** Scene frame: backdrop, slow cross-fade in, progress bar, small header, and the content on the musical clock. */
const Scene: React.FC<{ i: number; p: Palette; v: number; children: React.ReactNode }> = ({ i, p, v, children }) => {
  const frame = useCurrentFrame();
  const { t, stats } = useC();
  const pre = i === 0 ? 0 : PRE;
  const fade = i === 0 ? 1 : interpolate(frame, [0, PRE], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const prog = interpolate(frame - pre, [0, sceneLength(i)], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: fade, transform: `scale(${1.04 - 0.04 * fade})` }}>
      <Backdrop p={p} v={v} />
      <Progress i={i} p={prog} />
      <div style={{ position: "absolute", top: 106, left: 58, right: 58, display: "flex", justifyContent: "space-between", fontFamily: font, fontWeight: 700, fontSize: 26, letterSpacing: 3, color: "rgba(255,255,255,0.7)" }}>
        <span>{t.footer(stats.year)}</span>
        <span>{String(i + 1).padStart(2, "0")} / {SCENES}</span>
      </div>
      <Sequence from={pre} layout="none">
        <div style={{ position: "absolute", inset: 0, padding: "210px 80px 150px", display: "flex", flexDirection: "column", justifyContent: "center" }}>{children}</div>
      </Sequence>
    </AbsoluteFill>
  );
};

/** A line of text on a dark translucent pill: guaranteed contrast over any background art. */
const Chip: React.FC<{ children: React.ReactNode; size?: number; style?: React.CSSProperties }> = ({ children, size = 38, style }) => (
  <div style={{ alignSelf: "flex-start", fontFamily: font, fontWeight: 400, fontSize: size, lineHeight: 1.35, color: "#fff", background: "rgba(14,14,18,0.78)", border: "1px solid rgba(255,255,255,0.16)", borderRadius: 30, padding: "14px 30px", backdropFilter: "blur(12px)", ...style }}>{children}</div>
);

/** Dark rounded panel used for lists and stat tiles. */
const Panel: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ background: "rgba(20,20,24,0.62)", border: "1px solid rgba(255,255,255,0.14)", borderRadius: 44, padding: "34px 38px", backdropFilter: "blur(14px)", ...style }}>{children}</div>
);

// ---------- scenes ----------
const Intro: React.FC = () => {
  const { t, stats } = useC();
  const p = palettes.lime;
  const short = (iso: string) => dateLabel(iso, t.months);
  return (
    <Scene i={0} p={p} v={0}>
      <Pop><Body size={34} style={{ letterSpacing: 2 }}>{t.intro.top(stats.spanDays, short(stats.from), short(stats.to))}</Body></Pop>
      {(() => {
        // an honest title: when the history does not reach back to the start of the year it says "since"
        const line1 = stats.partial || stats.year === null ? t.intro.since(short(stats.from)) : t.intro.line1(stats.year);
        return <Pop d={10} style={{ marginTop: 40 }}><Display size={fitDisplay(line1.length, 150, 900)} color="#fff" weight={300}>{line1}</Display></Pop>;
      })()}
      <Pop d={20}><Display size={fitDisplay(t.intro.line2.length, 190)} color={p.main}>{t.intro.line2}</Display></Pop>
      <Pop d={30}><Display size={fitDisplay(t.intro.line3.length, 130, 860)} color="#fff">{t.intro.line3}</Display></Pop>
      <Sparkle x={930} y={780} size={110} c={p.main} />
      <Pop d={50} style={{ marginTop: 70 }}><Body size={30} style={{ opacity: 0.7 }}>{t.cards.madeBy}</Body></Pop>
    </Scene>
  );
};

const Messages: React.FC = () => {
  const { t, stats } = useC();
  const p = palettes.lilac;
  return (
    <Scene i={1} p={p} v={1}>
      <Pop><Body size={46}>{t.messages.kicker}</Body></Pop>
      <Display size={fitDisplay(String(stats.prompts).length + 1, 300)} color={p.main} style={{ marginTop: 20 }}><Count to={stats.prompts} /></Display>
      <Pop d={30}><Display size={110} color="#fff" weight={700}>{t.messages.unit}</Display></Pop>
      <Pop d={50} style={{ marginTop: 50 }}><Body size={42}><B>{stats.sessions}</B> {t.messages.sessions} · <B>{stats.activeDays}</B> {t.messages.activeDays}</Body></Pop>
      {stats.longestSession.minutes >= 30 && <Pop d={60} style={{ marginTop: 14 }}><Chip>{t.messages.longest(duration(stats.longestSession.minutes))}</Chip></Pop>}
      <Pop d={68} style={{ marginTop: 40 }}><Chip>{t.quip.messages}</Chip></Pop>
    </Scene>
  );
};

const Hours: React.FC = () => {
  const frame = useCurrentFrame();
  const { t, stats, fmt } = useC();
  const p = palettes.coral;
  const days = stats.activeHours / 24;
  const cells = Math.max(1, Math.min(10, Math.ceil(days)));
  return (
    <Scene i={2} p={p} v={2}>
      <Pop><Body size={46}>{t.hours.kicker}</Body></Pop>
      <Display size={fitDisplay(fmt(stats.activeHours, 1).length, 280)} color={p.main} style={{ marginTop: 20 }}><Count to={stats.activeHours} dec={1} /></Display>
      <Pop d={30}><Display size={fitDisplay(t.hours.unit.length, 100)} color="#fff" weight={700}>{t.hours.unit}</Display></Pop>
      {days >= 1 && <Pop d={50} style={{ marginTop: 44 }}><Chip>{t.hours.sleep(fmt(days, 1))}</Chip></Pop>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 16, marginTop: 40 }}>
        {Array.from({ length: cells }).map((_, k) => {
          const filled = Math.min(1, Math.max(0, days - k));
          const a = interpolate(frame, [64 + k * 4, 76 + k * 4], [0, 1], clamp);
          return (
            <div key={k} style={{ height: 70, borderRadius: 35, border: "3px solid rgba(255,255,255,0.8)", overflow: "hidden", opacity: a }}>
              <div style={{ width: `${filled * 100}%`, height: "100%", background: p.main }} />
            </div>
          );
        })}
      </div>
      <Pop d={90} style={{ marginTop: 36 }}><Chip>{t.quip.hours}</Chip></Pop>
    </Scene>
  );
};

/** Fallback content for scenes whose data is empty (a short history): your busiest weekday, as bars. */
const WeekBody: React.FC<{ p: Palette }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { t, stats, fmt } = useC();
  const wk = stats.weekdays;
  const max = Math.max(...wk, 1);
  const best = wk.indexOf(max);
  return (
    <>
      <Pop><Body size={46}>{t.week.kicker}</Body></Pop>
      <Pop d={8}><Display size={fitDisplay(t.weekdays[best].length, 200, 900)} color={p.main} style={{ marginTop: 20 }}>{t.weekdays[best]}</Display></Pop>
      <Pop d={22}><Display size={80} color="#fff" weight={300}>{fmt(max)} {t.week.unit}</Display></Pop>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14, height: 360, marginTop: 56 }}>
        {wk.map((v, k) => {
          const g = interpolate(frame, [30 + k * 4, 60 + k * 4], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
          return (
            <div key={k} style={{ flex: 1, textAlign: "center" }}>
              <div style={{ height: Math.max(8, (v / max) * 320 * g), background: k === best ? p.main : "rgba(255,255,255,0.3)", borderRadius: 12 }} />
              <div style={{ fontFamily: font, fontWeight: 700, fontSize: 26, color: "rgba(255,255,255,0.7)", marginTop: 10 }}>{t.weekdays[k].slice(0, 3)}</div>
            </div>
          );
        })}
      </div>
    </>
  );
};

/** Fallback content: the longest session by active time. */
const LongestBody: React.FC<{ p: Palette }> = ({ p }) => {
  const { t, stats, fmt } = useC();
  return (
    <>
      <Pop><Body size={46}>{t.messages.longest("").replace(/[:：]\s*$/, "")}</Body></Pop>
      <Display size={fitDisplay(duration(stats.longestSession.minutes).length, 250, 900)} color={p.main} style={{ marginTop: 20 }}>{duration(stats.longestSession.minutes)}</Display>
      <Pop d={30} style={{ marginTop: 20 }}><Body size={40}><B>{fmt(stats.longestSession.prompts)}</B> {t.messages.unit.replace(/\.$/, "")}</Body></Pop>
    </>
  );
};

const Word: React.FC = () => {
  const { t, stats, fmt } = useC();
  const p = palettes.sun;
  const top = stats.words[0] ?? { word: "—", count: 0 };
  if (stats.words.length === 0) return <Scene i={3} p={p} v={3}><WeekBody p={p} /></Scene>;
  return (
    <Scene i={3} p={p} v={3}>
      <Pop><Body size={46}>{t.word.kicker}</Body></Pop>
      <Pop d={10} style={{ marginTop: 26 }}><Display size={fitDisplay(top.word.length, 230)} color={p.main} style={{ whiteSpace: "nowrap" }}>{top.word}</Display></Pop>
      <Pop d={24}><Display size={110} color="#fff" weight={300}>×<Count to={top.count} d={24} dur={50} /></Display></Pop>
      <Pop d={50} style={{ marginTop: 50 }}>
        <Panel>
          {stats.words.slice(1, 5).map((w, k) => (
            <div key={w.word} style={{ display: "flex", justifyContent: "space-between", fontFamily: font, fontSize: 44, fontWeight: 700, color: "#fff", padding: "10px 0", borderBottom: k < 3 ? "1px solid rgba(255,255,255,0.14)" : "none" }}>
              <span><span style={{ color: p.main }}>{k + 2}</span>&nbsp;&nbsp;{w.word}</span>
              <span style={{ opacity: 0.7 }}>{fmt(w.count)}</span>
            </div>
          ))}
        </Panel>
      </Pop>
      {stats.polite > 0 && <Pop d={90} style={{ marginTop: 34 }}><Chip>{t.word.polite(fmt(stats.polite))}</Chip></Pop>}
    </Scene>
  );
};

const PeakHour: React.FC = () => {
  const frame = useCurrentFrame();
  const { t, stats } = useC();
  const p = palettes.sky;
  const h = stats.hours;
  const max = Math.max(...h, 1);
  const peak = h.indexOf(max);
  const total = h.reduce((a, b) => a + b, 0) || 1;
  const night = Math.round(([20, 21, 22, 23, 0, 1, 2, 3, 4].reduce((a, k) => a + h[k], 0) / total) * 100);
  return (
    <Scene i={4} p={p} v={0}>
      <Pop><Body size={46}>{t.peak.kicker}</Body></Pop>
      <Pop d={8}><Display size={260} color={p.main} style={{ marginTop: 10 }}>{t.hourLabel(peak)}</Display></Pop>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 7, height: 420, marginTop: 50 }}>
        {h.map((v, k) => {
          const g = interpolate(frame, [26 + k * 1.6, 56 + k * 1.6], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
          return <div key={k} style={{ flex: 1, height: Math.max(8, (v / max) * 420 * g), background: k === peak ? p.main : "rgba(255,255,255,0.3)", borderRadius: 10 }} />;
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: font, fontWeight: 700, fontSize: 26, color: "rgba(255,255,255,0.7)", marginTop: 12 }}>
        {[0, 6, 12, 18].map((x) => <span key={x}>{t.hourLabel(x)}</span>)}
        <span>{t.hourLabel(23)}</span>
      </div>
      <Pop d={90} style={{ marginTop: 44 }}>{night >= 30 ? <Chip size={40}><B c={p.main}>{night}%</B> {t.peak.owl(night).replace(/^\d+ ?%\s*/, "")}</Chip> : <Chip>{t.quip.peak}</Chip>}</Pop>
    </Scene>
  );
};

const Streak: React.FC = () => {
  const { t, stats, fmt } = useC();
  const p = palettes.lime;
  const wk = stats.weekdays;
  const best = wk.indexOf(Math.max(...wk, 0));
  return (
    <Scene i={5} p={p} v={1}>
      <Pop><Body size={46}>{t.streak.kicker}</Body></Pop>
      <Display size={300} color={p.main} style={{ marginTop: 20 }}><Count to={stats.longestStreak} /></Display>
      <Pop d={30}><Display size={fitDisplay(t.streak.unit.length, 100)} color="#fff" weight={700}>{t.streak.unit}</Display></Pop>
      <div style={{ marginTop: 44 }}><Heatmap days={stats.days} from={stats.from} to={stats.to} color={p.main} streak={stats.longestStreak} start={40} /></div>
      <Pop d={100} style={{ marginTop: 44 }}>
        <Panel style={{ alignSelf: "flex-start" }}>
          <Body size={30} style={{ opacity: 0.7 }}>{t.streak.busiest}</Body>
          <Display size={52} color="#fff" weight={700}>{dateLabel(stats.busiestDay.date, t.months)} · {fmt(stats.busiestDay.count)} {t.streak.msgs}</Display>
        </Panel>
      </Pop>
      <Pop d={118} style={{ marginTop: 28 }}><Chip>{t.streak.weekday(t.weekdays[Math.max(best, 0)])}</Chip></Pop>
      <Pop d={132} style={{ marginTop: 14 }}><Chip>{t.quip.streak}</Chip></Pop>
    </Scene>
  );
};

const Tools: React.FC = () => {
  const frame = useCurrentFrame();
  const { t, stats, fmt } = useC();
  const p = palettes.lilac;
  const rows = stats.tools.slice(0, 5);
  const max = Math.max(...rows.map((r) => r.count), 1);
  if (rows.length === 0) return <Scene i={6} p={p} v={2}><LongestBody p={p} /></Scene>;
  return (
    <Scene i={6} p={p} v={2}>
      <Pop><Body size={46}>{t.tools.kicker}</Body></Pop>
      <Display size={fitDisplay(fmt(stats.toolCalls).length, 240)} color={p.main} style={{ marginTop: 20 }}><Count to={stats.toolCalls} /></Display>
      <Pop d={26}><Display size={96} color="#fff" weight={700}>{t.tools.unit}</Display></Pop>
      <Pop d={44} style={{ marginTop: 44 }}>
        <Panel>
          {rows.map((r, k) => {
            const w = interpolate(frame, [54 + k * 8, 84 + k * 8], [0, r.count / max], { ...clamp, easing: Easing.out(Easing.cubic) });
            return (
              <div key={r.name} style={{ padding: "10px 0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontFamily: font, fontWeight: 700, fontSize: 36, color: "#fff" }}>
                  <span><span style={{ color: p.main }}>{k + 1}</span>&nbsp;&nbsp;{r.name}</span>
                  <span style={{ opacity: 0.7 }}>{fmt(r.count)}</span>
                </div>
                <div style={{ height: 14, borderRadius: 7, background: "rgba(255,255,255,0.14)", marginTop: 8 }}>
                  <div style={{ width: `${w * 100}%`, height: "100%", borderRadius: 7, background: k === 0 ? p.main : "rgba(255,255,255,0.6)" }} />
                </div>
              </div>
            );
          })}
        </Panel>
      </Pop>
      <Pop d={110} style={{ marginTop: 30 }}><Chip>{t.quip.tools}</Chip></Pop>
    </Scene>
  );
};

const Models: React.FC = () => {
  const frame = useCurrentFrame();
  const { t, stats } = useC();
  const p = palettes.coral;
  const models = stats.models.slice(0, 5);
  const total = models.reduce((a, m) => a + m.count, 0) || 1;
  const cols = [p.main, "#fff", p.a, p.b, p.c];
  if (models.length === 0) return <Scene i={7} p={p} v={3}><WeekBody p={p} /></Scene>;
  const R = 240;
  const C = 2 * Math.PI * R;
  const grow = interpolate(frame, [20, 80], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  let acc = 0;
  return (
    <Scene i={7} p={p} v={3}>
      <Pop><Body size={46}>{t.models.kicker}</Body></Pop>
      <Pop d={8}><Display size={fitDisplay(models[0]?.name.length ?? 6, 170)} color={p.main} style={{ marginTop: 14, whiteSpace: "nowrap" }}>{models[0]?.name}</Display></Pop>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 40 }}>
        <svg width={600} height={600} viewBox="-300 -300 600 600" style={{ transform: "rotate(-90deg)" }}>
          {models.map((m, k) => {
            const f = m.count / total;
            const el = <circle key={m.name} r={R} fill="none" stroke={cols[k]} strokeWidth={90} strokeLinecap="butt" strokeDasharray={`${Math.max(0, f * C * grow - 8)} ${C}`} strokeDashoffset={-acc * C * grow} />;
            acc += f;
            return el;
          })}
        </svg>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 24 }}>
        {models.map((m, k) => (
          <Pop key={m.name} d={70 + k * 7}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: font, fontWeight: 700, fontSize: 32, color: "#fff" }}>
              <div style={{ width: 28, height: 28, borderRadius: 14, background: cols[k], flex: "none" }} />
              {m.name} {Math.round((m.count / total) * 100)}%
            </div>
          </Pop>
        ))}
      </div>
    </Scene>
  );
};

const Tokens: React.FC = () => {
  const { t, stats, fmt } = useC();
  const p = palettes.sun;
  const novels = Math.max(1, Math.round((stats.outputTokens * 0.75) / 80000));
  return (
    <Scene i={8} p={p} v={1}>
      <Pop><Body size={46}>{t.tokens.kicker}</Body></Pop>
      <Display size={fitDisplay(fmt(stats.outputTokens / 1e6, 1).length + 1, 250, 900)} color={p.main} style={{ marginTop: 20 }}><Count to={stats.outputTokens / 1e6} dec={1} dur={70} />M</Display>
      <Pop d={30}><Display size={100} color="#fff" weight={700}>{t.tokens.unit}</Display></Pop>
      <Pop d={56} style={{ marginTop: 50 }}>
        <Panel>
          <Display size={fitDisplay(fmt(novels).length + t.tokens.novels.length + 3, 70, 840)} color="#fff">≈ {fmt(novels)} {t.tokens.novels}</Display>
          <Body size={32} style={{ marginTop: 8, opacity: 0.75 }}>{t.tokens.novelsSub}</Body>
        </Panel>
      </Pop>
      {stats.cacheReadTokens > 1e8 && <Pop d={84} style={{ marginTop: 34 }}><Chip>{t.tokens.cache(fmt(stats.cacheReadTokens / 1e9, 1))}</Chip></Pop>}
      {stats.costEstimate !== undefined && <Pop d={96} style={{ marginTop: 20 }}><Chip>{t.tokens.cost(`$${fmt(stats.costEstimate, 0)}`)}</Chip></Pop>}
      <Pop d={110} style={{ marginTop: 20 }}><Chip>{t.quip.tokens}</Chip></Pop>
    </Scene>
  );
};

const Folders: React.FC = () => {
  const frame = useCurrentFrame();
  const { t, stats, fmt } = useC();
  const p = palettes.lime;
  const rows = stats.folders.slice(0, 4);
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <Scene i={9} p={p} v={2}>
      <Pop><Body size={46}>{t.folders.kicker}</Body></Pop>
      <Pop d={8}><Display size={fitDisplay(t.folders.title.length, 130)} color={p.main} style={{ marginTop: 14 }}>{t.folders.title}</Display></Pop>
      <Pop d={30} style={{ marginTop: 46 }}>
        <Panel style={{ padding: "26px 38px" }}>
          {rows.map((r, k) => {
            const w = interpolate(frame, [46 + k * 10, 80 + k * 10], [0, r.count / max], { ...clamp, easing: Easing.out(Easing.cubic) });
            return (
              <div key={r.name} style={{ padding: "16px 0", borderBottom: k < rows.length - 1 ? "1px solid rgba(255,255,255,0.14)" : "none" }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 22 }}>
                  <Display size={60} color={p.main} weight={800}>{k + 1}</Display>
                  <div style={{ flex: 1, minWidth: 0, fontFamily: font, fontWeight: 800, fontSize: 44, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {r.name === "~" ? t.folders.home : r.name}
                  </div>
                  <div style={{ fontFamily: font, fontWeight: 700, fontSize: 34, color: "rgba(255,255,255,0.7)" }}>{fmt(r.count)}</div>
                </div>
                <div style={{ height: 10, borderRadius: 5, background: "rgba(255,255,255,0.14)", marginTop: 12 }}>
                  <div style={{ width: `${w * 100}%`, height: "100%", borderRadius: 5, background: p.main }} />
                </div>
              </div>
            );
          })}
        </Panel>
      </Pop>
      <Pop d={110} style={{ marginTop: 30 }}><Chip>{t.folders.footnote} · {t.quip.folders}</Chip></Pop>
    </Scene>
  );
};

/** The finale shows the same collectible persona card that the share images use. */
const Finale: React.FC = () => {
  const frame = useCurrentFrame();
  const { t } = useC();
  const p = palettes.lilac;
  const s = spring({ frame: frame - 6, fps: 30, config: { damping: 20, stiffness: 80 } });
  return (
    <Scene i={10} p={p} v={0}>
      <div style={{ display: "flex", justifyContent: "center", transform: `translateY(${(1 - s) * 120}px) rotate(${(1 - s) * 6}deg) scale(${0.9 + 0.1 * s})`, opacity: Math.min(1, s * 1.6) }}>
        <PersonaCard p={p} width={760} />
      </div>
      <Pop d={70} style={{ marginTop: 56 }}><Body size={34} style={{ textAlign: "center", opacity: 0.75 }}>{t.finale.privacy}</Body></Pop>
    </Scene>
  );
};

const ORDER = [Intro, Messages, Hours, Word, PeakHour, Streak, Tools, Models, Tokens, Folders, Finale];

export const ClaudeWrapped: React.FC<WrappedProps> = ({ lang, music, stats }) => (
  <WrappedProvider lang={lang} stats={stats}>
    <AbsoluteFill style={{ background: "#17171a" }}>
      {ORDER.map((Scn, i) => (
        <Sequence key={i} from={sceneStart(i)} durationInFrames={sceneLength(i) + (i === 0 ? 0 : PRE)} layout="none">
          <Scn />
        </Sequence>
      ))}
      {music && <Audio src={staticFile("music.mp3")} volume={0.9} />}
    </AbsoluteFill>
  </WrappedProvider>
);
