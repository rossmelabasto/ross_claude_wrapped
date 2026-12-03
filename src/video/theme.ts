// Palette and font of the video. JetBrains Mono is bundled in public/fonts (SIL Open Font License).
import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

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

export const font = "JetBrains Mono";

export const fontsReady = Promise.all(
  (
    [
      ["JetBrainsMono-Regular.ttf", "400"],
      ["JetBrainsMono-Bold.ttf", "700"],
      ["JetBrainsMono-ExtraBold.ttf", "800"],
    ] as const
  ).map(([file, weight]) => loadFont({ family: font, url: staticFile(`fonts/${file}`), weight })),
);

// Fixed timing grid. 120 bpm: one bar = 2 s = 60 frames; a scene = 2 bars, so every cut lands on a downbeat
// of public/music.mp3 (see music/compose.py).
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const SCENE = 120; // frames between two cuts
export const PRE = 12; // frames a scene starts before its beat: the circle wipe finishes on the beat
export const SCENES = 11;
export const LAST_SCENE = 180; // the finale lasts 3 bars so the final chord can ring
export const DURATION = SCENE * (SCENES - 1) + LAST_SCENE; // 1380 frames = 46 s
