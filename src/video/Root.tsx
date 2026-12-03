import { Composition, continueRender, delayRender } from "remotion";
import { useState } from "react";
import { ClaudeWrapped, wrappedSchema, type WrappedProps } from "./Wrapped";
import { DURATION, FPS, HEIGHT, WIDTH, fontsReady } from "./theme";
import demo from "./demo-stats.json";
import type { Stats } from "./types";

// Default props are invented demo numbers (see demo-stats.json): `npm run studio` previews them.
// The CLI replaces them with your real stats through inputProps.
const defaultProps: WrappedProps = { lang: "en", music: true, stats: demo as unknown as Stats };

export const RemotionRoot: React.FC = () => {
  const [wait] = useState(() => delayRender("loading fonts"));
  fontsReady.then(() => continueRender(wait));
  return <Composition id="ClaudeWrapped" component={ClaudeWrapped} schema={wrappedSchema} defaultProps={defaultProps} durationInFrames={DURATION} fps={FPS} width={WIDTH} height={HEIGHT} />;
};
