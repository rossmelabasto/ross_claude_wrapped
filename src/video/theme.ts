// Palette and font of the video. JetBrains Mono is bundled in public/fonts (SIL Open Font License).
import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Accents of the Wrapped-style scenes: soft pastels on a dark, grainy charcoal background.
export const accent = {
  lime: "#c8f07a",
  lilac: "#a9a4ff",
  coral: "#ff9f93",
  sky: "#8fd9ff",
  sun: "#ffd978",
} as const;

export const charcoal = "#17171a";

export const color = {
  black: "#000000",
  text: "#ebebeb",
  dark: "#2e2e2e",
  lime: "#afff00",
  purple: "#8002fe",
  lilac: "#a685fe",
  pink: "#ff12a3",
  cyan: "#00d9fc",
  orange: "#fd9905",
  yellow: "#fddc09",
} as const;

export const font = "JetBrains Mono"; // small labels and body text
export const display = "Unbounded"; // wide heavy headings and big numbers (SIL OFL, public/fonts)

export const fontsReady = Promise.all([
  loadFont({ family: display, url: staticFile("fonts/Unbounded-Variable.woff2"), weight: "200 900" }),
  ...(
    [
      ["JetBrainsMono-Regular.ttf", "400"],
      ["JetBrainsMono-Bold.ttf", "700"],
      ["JetBrainsMono-ExtraBold.ttf", "800"],
    ] as const
  ).map(([file, weight]) => loadFont({ family: font, url: staticFile(`fonts/${file}`), weight })),
]);

// Fixed timing grid. 96 bpm: one bar = 2.5 s = 75 frames; a scene = 2 bars (5 s), so every scene change lands on a
// downbeat of public/music.mp3 (see music/compose.py). The next scene fades in over PRE frames and is fully
// visible exactly on the beat.
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const SCENE = 150; // frames between two scene changes
export const PRE = 24; // frames a scene starts before its beat: the cross-fade finishes on the beat
export const SCENES = 11;
export const LAST_SCENE = 225; // the finale lasts 3 bars so the final chord can ring
export const DURATION = SCENE * (SCENES - 1) + LAST_SCENE; // 1725 frames = 57.5 s
