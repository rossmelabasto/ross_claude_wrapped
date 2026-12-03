// Claude Wrapped (1080x1920, 30 fps, 46 s): a Spotify-Wrapped-style recap of your Claude Code usage.
// Eleven full-screen colour scenes. Scene N covers bars 2N and 2N+1 of public/music.mp3, and its circular wipe
// finishes exactly on the downbeat; content animates from that beat (a nested <Sequence> shifts the clock).
import React, { createContext, useContext } from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { z } from "zod";
import { color, font, HEIGHT, LAST_SCENE, PRE, SCENE, SCENES, WIDTH } from "./theme";
import { locales, text, type Text } from "./i18n";
import type { Lang, Stats } from "./types";

export const wrappedSchema = z.object({
  lang: z.enum(["en", "es"]),
  music: z.boolean(),
  stats: z.any(),
});
export type WrappedProps = { lang: Lang; music: boolean; stats: Stats };

// ---------- shared context ----------
type Ctx = { t: Text; stats: Stats; locale: string; fmt: (n: number, dec?: number) => string };
const Ctx = createContext<Ctx>(null as unknown as Ctx);
const useC = () => useContext(Ctx);

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const sceneStart = (i: number) => (i === 0 ? 0 : i * SCENE - PRE);
const sceneLength = (i: number) => (i === SCENES - 1 ? LAST_SCENE : SCENE);

// ---------- building blocks ----------
/** Springs in from below with a small rotation; `d` = delay in frames. */
const Pop: React.FC<{ d?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ d = 0, children, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - d, fps, config: { damping: 13, stiffness: 140 } });
  return (
    <div style={{ opacity: Math.min(1, s * 1.6), transform: `translateY(${(1 - s) * 90}px) rotate(${(1 - s) * -3}deg) scale(${0.85 + 0.15 * s})`, ...style }}>
      {children}
    </div>
  );
};

/** Number that counts up from 0 with an ease-out. */
const Count: React.FC<{ to: number; dec?: number; d?: number; dur?: number }> = ({ to, dec = 0, d = 6, dur = 45 }) => {
  const frame = useCurrentFrame();
  const { fmt } = useC();
  const v = interpolate(frame, [d, d + dur], [0, to], { ...clamp, easing: Easing.out(Easing.cubic) });
  return <>{fmt(v, dec)}</>;
};

const Kicker: React.FC<{ children: React.ReactNode; fg: string }> = ({ children, fg }) => (
  <div style={{ fontFamily: font, fontWeight: 700, fontSize: 38, letterSpacing: 2, textTransform: "uppercase", color: fg, opacity: 0.85 }}>{children}</div>
);

const Big: React.FC<{ children: React.ReactNode; fg: string; size?: number; style?: React.CSSProperties }> = ({ children, fg, size = 300, style }) => (
  <div style={{ fontFamily: font, fontWeight: 800, fontSize: size, lineHeight: 0.92, letterSpacing: -size / 18, color: fg, ...style }}>{children}</div>
);

/** Largest font size that keeps `chars` monospace characters inside `width` px. */
const fit = (chars: number, max: number, width = 900) => Math.min(max, Math.floor(width / (0.6 * Math.max(chars, 1))));

/** Slowly rotating sunburst behind the content. */
const Rays: React.FC<{ c: string; op?: number }> = ({ c, op = 0.14 }) => {
  const frame = useCurrentFrame();
  const pts = (k: number) => `${2200 * Math.cos((k * 2 * Math.PI) / 16)},${2200 * Math.sin((k * 2 * Math.PI) / 16)}`;
  return (
    <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
      <g transform={`translate(540 960) rotate(${frame * 0.5})`} opacity={op}>
        {Array.from({ length: 16 }).map((_, i) => (
          <polygon key={i} points={`0,0 ${pts(i)} ${pts(i + 0.5)}`} fill={c} />
        ))}
      </g>
    </svg>
  );
};

/** Floating circles: cheap background motion. */
const Bubbles: React.FC<{ c: string; op?: number }> = ({ c, op = 0.18 }) => {
  const frame = useCurrentFrame();
  const bs = [[140, 300, 220], [900, 520, 140], [180, 1500, 170], [880, 1700, 260], [760, 140, 90]];
  return (
    <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
      {bs.map(([x, y, r], i) => (
        <circle key={i} cx={x + Math.sin(frame / 22 + i) * 28} cy={y + Math.cos(frame / 27 + i * 2) * 36} r={r} fill={c} opacity={op} />
      ))}
    </svg>
  );
};

/**
 * Stories-style progress bar: one rounded segment per scene. Past scenes are full, the current one fills linearly
 * with the scene's own clock, future ones are an empty track. The fill has a bright cap so the motion reads on any colour.
 */
const Progress: React.FC<{ i: number; p: number; fg: string }> = ({ i, p, fg }) => (
  <div style={{ position: "absolute", top: 62, left: 56, right: 56, display: "flex", gap: 8 }}>
    {Array.from({ length: SCENES }).map((_, k) => {
      const w = k < i ? 1 : k === i ? p : 0;
      return (
        <div key={k} style={{ flex: 1, height: 10, borderRadius: 5, position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0, background: fg, opacity: 0.28 }} />
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${w * 100}%`, background: fg }} />
        </div>
      );
    })}
  </div>
);

/** Scene frame: colour block, circular entrance, progress bar, header, and the content on the musical clock. */
const Scene: React.FC<{ i: number; bg: string; fg: string; rays?: boolean; deco?: string; children: React.ReactNode }> = ({ i, bg, fg, rays, deco, children }) => {
  const frame = useCurrentFrame();
  const { t, stats } = useC();
  const pre = i === 0 ? 0 : PRE;
  const radius = i === 0 ? 160 : interpolate(frame, [0, PRE + 6], [0, 160], { ...clamp, easing: Easing.out(Easing.cubic) });
  const p = interpolate(frame - pre, [0, sceneLength(i)], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: bg, clipPath: `circle(${radius}% at 50% 62%)`, overflow: "hidden" }}>
      {rays ? <Rays c={deco ?? fg} /> : <Bubbles c={deco ?? fg} />}
      <Progress i={i} p={p} fg={fg} />
      <div style={{ position: "absolute", top: 98, left: 58, right: 58, display: "flex", justifyContent: "space-between", fontFamily: font, fontWeight: 700, fontSize: 28, letterSpacing: 3, color: fg, opacity: 0.8 }}>
        <span>{t.footer(stats.year)}</span>
        <span>{String(i + 1).padStart(2, "0")} / {SCENES}</span>
      </div>
      <Sequence from={pre} layout="none">
        <div style={{ position: "absolute", inset: 0, padding: "200px 80px 150px", display: "flex", flexDirection: "column", justifyContent: "center" }}>{children}</div>
      </Sequence>
    </AbsoluteFill>
  );
};

const dateLabel = (iso: string, months: string[]) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${months[m - 1]}`;
};

// ---------- scenes ----------
const Intro: React.FC = () => {
  const { t, stats } = useC();
  const short = (iso: string) => dateLabel(iso, t.months);
  return (
    <Scene i={0} bg={color.black} fg={color.lime} rays deco={color.lime}>
      <Pop><Kicker fg={color.text}>{t.intro.top(stats.spanDays, short(stats.from), short(stats.to))}</Kicker></Pop>
      <Pop d={6} style={{ marginTop: 30 }}><Big fg={color.text} size={170}>{t.intro.line1(stats.year)}</Big></Pop>
      <Pop d={12}><Big fg={color.lime} size={250}>{t.intro.line2}</Big></Pop>
      <Pop d={18}><Big fg={color.black} size={250} style={{ background: color.lime, display: "inline-block", padding: "10px 34px", transform: "rotate(-3deg)", marginTop: 14, borderRadius: 18, alignSelf: "flex-start" }}>{t.intro.line3}</Big></Pop>
    </Scene>
  );
};

const Messages: React.FC = () => {
  const { t, stats } = useC();
  return (
    <Scene i={1} bg={color.lime} fg={color.black} deco={color.black}>
      <Pop><Kicker fg={color.black}>{t.messages.kicker}</Kicker></Pop>
      <Big fg={color.black} size={fit(String(stats.prompts).length + 1, 330)}><Count to={stats.prompts} /></Big>
      <Pop d={30}><Big fg={color.black} size={120}>{t.messages.unit}</Big></Pop>
      <div style={{ display: "flex", gap: 24, marginTop: 70 }}>
        {[[stats.sessions, t.messages.sessions], [stats.activeDays, t.messages.activeDays]].map(([n, label], k) => (
          <Pop key={k} d={44 + k * 8} style={{ flex: 1 }}>
            <div style={{ background: color.black, borderRadius: 36, padding: "30px 20px", textAlign: "center", transform: `rotate(${k ? 2 : -2}deg)` }}>
              <div style={{ fontFamily: font, fontWeight: 800, fontSize: 110, color: color.lime }}>{n}</div>
              <div style={{ fontFamily: font, fontWeight: 700, fontSize: 34, color: color.text }}>{label}</div>
            </div>
          </Pop>
        ))}
      </div>
    </Scene>
  );
};

const Hours: React.FC = () => {
  const frame = useCurrentFrame();
  const { t, stats, fmt } = useC();
  const days = stats.activeHours / 24;
  const cells = Math.max(1, Math.min(10, Math.ceil(days)));
  return (
    <Scene i={2} bg={color.purple} fg={color.text} rays deco={color.lilac}>
      <Pop><Kicker fg={color.text}>{t.hours.kicker}</Kicker></Pop>
      <Big fg={color.lime} size={fit(fmt(stats.activeHours, 1).length, 300)}><Count to={stats.activeHours} dec={1} /></Big>
      <Pop d={28}><Big fg={color.text} size={fit(t.hours.unit.length, 120)}>{t.hours.unit}</Big></Pop>
      <Pop d={40} style={{ marginTop: 50 }}><Kicker fg={color.text}>{t.hours.sleep(fmt(days, 1))}</Kicker></Pop>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 16, marginTop: 40 }}>
        {Array.from({ length: cells }).map((_, k) => {
          const filled = Math.min(1, Math.max(0, days - k));
          const a = interpolate(frame, [50 + k * 3, 60 + k * 3], [0, 1], clamp);
          return (
            <div key={k} style={{ height: 80, borderRadius: 18, border: `4px solid ${color.text}`, overflow: "hidden", opacity: a }}>
              <div style={{ width: `${filled * 100}%`, height: "100%", background: color.lime }} />
            </div>
          );
        })}
      </div>
    </Scene>
  );
};

const Word: React.FC = () => {
  const { t, stats, fmt } = useC();
  const top = stats.words[0] ?? { word: "—", count: 0 };
  return (
    <Scene i={3} bg={color.pink} fg={color.black} rays deco={color.black}>
      <Pop><Kicker fg={color.black}>{t.word.kicker}</Kicker></Pop>
      <Pop d={8}><Big fg={color.black} size={fit(top.word.length, 310)} style={{ transform: "rotate(-4deg)", marginTop: 20, marginBottom: 24, whiteSpace: "nowrap" }}>{top.word}</Big></Pop>
      <Pop d={22}><Big fg={color.text} size={170}>×<Count to={top.count} d={22} dur={40} /></Big></Pop>
      <div style={{ marginTop: 50, display: "flex", flexDirection: "column", gap: 14 }}>
        {stats.words.slice(1, 5).map((w, k) => (
          <Pop key={w.word} d={50 + k * 7}>
            <div style={{ display: "flex", justifyContent: "space-between", fontFamily: font, fontWeight: 700, fontSize: 52, color: color.black, borderBottom: `4px solid ${color.black}`, paddingBottom: 6 }}>
              <span>{k + 2}. {w.word}</span>
              <span>{fmt(w.count)}</span>
            </div>
          </Pop>
        ))}
      </div>
      {stats.polite > 0 && <Pop d={90} style={{ marginTop: 34 }}><Kicker fg={color.black}>{t.word.polite(fmt(stats.polite))}</Kicker></Pop>}
    </Scene>
  );
};

const PeakHour: React.FC = () => {
  const frame = useCurrentFrame();
  const { t, stats } = useC();
  const h = stats.hours;
  const max = Math.max(...h, 1);
  const peak = h.indexOf(max);
  const total = h.reduce((a, b) => a + b, 0) || 1;
  const night = Math.round(([20, 21, 22, 23, 0, 1, 2, 3, 4].reduce((a, k) => a + h[k], 0) / total) * 100);
  return (
    <Scene i={4} bg={color.cyan} fg={color.black} deco={color.black}>
      <Pop><Kicker fg={color.black}>{t.peak.kicker}</Kicker></Pop>
      <Pop d={6}><Big fg={color.black} size={300}>{t.hourLabel(peak)}</Big></Pop>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 480, marginTop: 40 }}>
        {h.map((v, k) => {
          const g = interpolate(frame, [18 + k * 1.4, 36 + k * 1.4], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
          return <div key={k} style={{ flex: 1, height: (v / max) * 480 * g, background: k === peak ? color.black : "rgba(0,0,0,0.38)", borderRadius: 8 }} />;
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: font, fontWeight: 700, fontSize: 28, color: color.black, marginTop: 10 }}>
        {[0, 6, 12, 18].map((x) => <span key={x}>{t.hourLabel(x)}</span>)}
        <span>{t.hourLabel(23)}</span>
      </div>
      {night >= 30 && <Pop d={70} style={{ marginTop: 50 }}><Kicker fg={color.black}>{t.peak.owl(night)}</Kicker></Pop>}
    </Scene>
  );
};

const Streak: React.FC = () => {
  const frame = useCurrentFrame();
  const { t, stats, fmt } = useC();
  const n = Math.min(stats.longestStreak, 40);
  const box = Math.max(20, Math.min(40, Math.floor(920 / n) - 8));
  return (
    <Scene i={5} bg={color.orange} fg={color.black} rays deco={color.yellow}>
      <Pop><Kicker fg={color.black}>{t.streak.kicker}</Kicker></Pop>
      <Big fg={color.black} size={330}><Count to={stats.longestStreak} /></Big>
      <Pop d={24}><Big fg={color.text} size={fit(t.streak.unit.length, 110)}>{t.streak.unit}</Big></Pop>
      <div style={{ display: "flex", gap: 8, marginTop: 50, flexWrap: "wrap" }}>
        {Array.from({ length: n }).map((_, k) => {
          const a = interpolate(frame, [30 + k * 2, 36 + k * 2], [0, 1], clamp);
          const s = interpolate(frame, [30 + k * 2, 38 + k * 2], [0.2, 1], { ...clamp, easing: Easing.out(Easing.back(3)) });
          return <div key={k} style={{ width: box, height: box, borderRadius: 10, background: color.black, opacity: a, transform: `scale(${s})` }} />;
        })}
      </div>
      <Pop d={74} style={{ marginTop: 60 }}>
        <div style={{ background: color.black, borderRadius: 36, padding: "26px 34px", transform: "rotate(-2deg)", alignSelf: "flex-start" }}>
          <div style={{ fontFamily: font, fontWeight: 700, fontSize: 34, color: color.text }}>{t.streak.busiest}</div>
          <div style={{ fontFamily: font, fontWeight: 800, fontSize: 70, color: color.yellow }}>
            {dateLabel(stats.busiestDay.date, t.months)} · {fmt(stats.busiestDay.count)} {t.streak.msgs}
          </div>
        </div>
      </Pop>
    </Scene>
  );
};

const Tools: React.FC = () => {
  const frame = useCurrentFrame();
  const { t, stats, fmt } = useC();
  const rows = stats.tools.slice(0, 5);
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <Scene i={6} bg={color.black} fg={color.lime} rays deco={color.lime}>
      <Pop><Kicker fg={color.text}>{t.tools.kicker}</Kicker></Pop>
      <Big fg={color.lime} size={fit(fmt(stats.toolCalls).length, 250)}><Count to={stats.toolCalls} /></Big>
      <Pop d={22}><Big fg={color.text} size={96}>{t.tools.unit}</Big></Pop>
      <div style={{ marginTop: 56, display: "flex", flexDirection: "column", gap: 20 }}>
        {rows.map((r, k) => {
          const w = interpolate(frame, [34 + k * 7, 60 + k * 7], [0, r.count / max], { ...clamp, easing: Easing.out(Easing.cubic) });
          return (
            <div key={r.name}>
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: font, fontWeight: 700, fontSize: 40, color: color.text }}>
                <span>{r.name}</span>
                <span>{fmt(r.count)}</span>
              </div>
              <div style={{ height: 34, borderRadius: 17, background: color.dark }}>
                <div style={{ width: `${w * 100}%`, height: "100%", borderRadius: 17, background: k === 0 ? color.lime : color.lilac }} />
              </div>
            </div>
          );
        })}
      </div>
    </Scene>
  );
};

const Models: React.FC = () => {
  const frame = useCurrentFrame();
  const { t, stats } = useC();
  const models = stats.models.slice(0, 5);
  const total = models.reduce((a, m) => a + m.count, 0) || 1;
  const cols = [color.lime, color.pink, color.cyan, color.yellow, color.orange];
  const R = 250;
  const C = 2 * Math.PI * R;
  const grow = interpolate(frame, [14, 60], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  let acc = 0;
  return (
    <Scene i={7} bg={color.lilac} fg={color.black} deco={color.purple}>
      <Pop><Kicker fg={color.black}>{t.models.kicker}</Kicker></Pop>
      <Pop d={6}><Big fg={color.black} size={fit(models[0]?.name.length ?? 6, 190)} style={{ marginTop: 10, whiteSpace: "nowrap" }}>{models[0]?.name}</Big></Pop>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 40 }}>
        <svg width={620} height={620} viewBox="-310 -310 620 620" style={{ transform: "rotate(-90deg)" }}>
          {models.map((m, k) => {
            const f = m.count / total;
            const el = <circle key={m.name} r={R} fill="none" stroke={cols[k]} strokeWidth={110} strokeDasharray={`${Math.max(0, f * C * grow - 6)} ${C}`} strokeDashoffset={-acc * C * grow} />;
            acc += f;
            return el;
          })}
        </svg>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 20 }}>
        {models.map((m, k) => (
          <Pop key={m.name} d={50 + k * 6}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: font, fontWeight: 700, fontSize: 34, color: color.black }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: cols[k], flex: "none" }} />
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
  const novels = Math.max(1, Math.round((stats.outputTokens * 0.75) / 80000));
  return (
    <Scene i={8} bg={color.lime} fg={color.black} rays deco={color.black}>
      <Pop><Kicker fg={color.black}>{t.tokens.kicker}</Kicker></Pop>
      <Big fg={color.black} size={270}><Count to={stats.outputTokens / 1e6} dec={1} dur={50} />M</Big>
      <Pop d={26}><Big fg={color.black} size={110}>{t.tokens.unit}</Big></Pop>
      <Pop d={42} style={{ marginTop: 56 }}>
        <div style={{ background: color.black, borderRadius: 36, padding: "30px 36px", transform: "rotate(2deg)" }}>
          <div style={{ fontFamily: font, fontWeight: 800, fontSize: 92, color: color.lime }}>≈ {fmt(novels)} {t.tokens.novels}</div>
          <div style={{ fontFamily: font, fontWeight: 700, fontSize: 32, color: color.text }}>{t.tokens.novelsSub}</div>
        </div>
      </Pop>
      <Pop d={64} style={{ marginTop: 40 }}><Kicker fg={color.black}>{t.tokens.cache(fmt(stats.cacheReadTokens / 1e9, 1))}</Kicker></Pop>
    </Scene>
  );
};

const Folders: React.FC = () => {
  const frame = useCurrentFrame();
  const { t, stats, fmt } = useC();
  const rows = stats.folders.slice(0, 4);
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <Scene i={9} bg={color.pink} fg={color.black} deco={color.black}>
      <Pop><Kicker fg={color.black}>{t.folders.kicker}</Kicker></Pop>
      <Pop d={6}><Big fg={color.black} size={150} style={{ marginTop: 10 }}>{t.folders.title}</Big></Pop>
      <div style={{ marginTop: 60, display: "flex", flexDirection: "column", gap: 34 }}>
        {rows.map((r, k) => {
          const w = interpolate(frame, [22 + k * 9, 52 + k * 9], [0, r.count / max], { ...clamp, easing: Easing.out(Easing.cubic) });
          return (
            <div key={r.name}>
              <div style={{ fontFamily: font, fontWeight: 800, fontSize: 46, color: color.black, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {k + 1}. {r.name === "~" ? t.folders.home : r.name}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 8 }}>
                <div style={{ height: 44, width: `${Math.max(w * 74, 0)}%`, background: color.black, borderRadius: 22 }} />
                <div style={{ fontFamily: font, fontWeight: 800, fontSize: 40, color: color.black }}>{fmt(r.count)}</div>
              </div>
            </div>
          );
        })}
      </div>
      <Pop d={72} style={{ marginTop: 50 }}><Kicker fg={color.black}>{t.folders.footnote}</Kicker></Pop>
    </Scene>
  );
};

const Finale: React.FC = () => {
  const { t, stats } = useC();
  const a = t.finale.owlLine[stats.persona.time];
  const b = t.finale.styleLine[stats.persona.style];
  return (
    <Scene i={10} bg={color.black} fg={color.lime} rays deco={color.purple}>
      <Pop><Kicker fg={color.text}>{t.finale.kicker}</Kicker></Pop>
      <Pop d={10} style={{ marginTop: 20 }}><Big fg={color.black} size={fit(a.length, 190)} style={{ background: color.lime, display: "inline-block", padding: "6px 30px", borderRadius: 18, transform: "rotate(-2deg)", whiteSpace: "nowrap" }}>{a}</Big></Pop>
      <Pop d={18} style={{ marginTop: 14 }}><Big fg={color.text} size={fit(b.length, 170)} style={{ whiteSpace: "nowrap" }}>{b}</Big></Pop>
      <Pop d={50} style={{ marginTop: 60 }}><Kicker fg={color.text}>{t.finale.blurb[stats.persona.time]}</Kicker></Pop>
      <Pop d={86} style={{ marginTop: 50 }}><Kicker fg={color.lilac}>{t.finale.privacy}</Kicker></Pop>
    </Scene>
  );
};

const ORDER = [Intro, Messages, Hours, Word, PeakHour, Streak, Tools, Models, Tokens, Folders, Finale];

export const ClaudeWrapped: React.FC<WrappedProps> = ({ lang, music, stats }) => {
  const locale = locales[lang];
  const fmt = (n: number, dec = 0) => n.toLocaleString(locale, { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return (
    <Ctx.Provider value={{ t: text[lang], stats, locale, fmt }}>
      <AbsoluteFill style={{ background: color.black }}>
        {ORDER.map((Scn, i) => (
          <Sequence key={i} from={sceneStart(i)} durationInFrames={sceneLength(i) + (i === 0 ? 0 : PRE)} layout="none">
            <Scn />
          </Sequence>
        ))}
        {music && <Audio src={staticFile("music.mp3")} volume={0.9} />}
      </AbsoluteFill>
    </Ctx.Provider>
  );
};
