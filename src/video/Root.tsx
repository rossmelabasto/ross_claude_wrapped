import { Composition, continueRender, delayRender } from "remotion";
import { useState } from "react";
import { ClaudeWrapped, wrappedSchema, type WrappedProps } from "./Wrapped";
import { cardIds, cardSchema, formats, ShareCard, type CardProps } from "./cards";
import { DURATION, FPS, HEIGHT, WIDTH, fontsReady } from "./theme";
import demo from "./demo-stats.json";
import type { Stats } from "./types";

// Default props are invented demo numbers (see demo-stats.json): `npm run studio` previews them.
// The CLI replaces them with your real stats through inputProps.
const stats = demo as unknown as Stats;
const defaultProps: WrappedProps = { lang: "en", music: true, stats };
const cardProps: CardProps = { lang: "en", card: cardIds[0], format: "story", stats };

export const RemotionRoot: React.FC = () => {
  const [wait] = useState(() => delayRender("loading fonts"));
  fontsReady.then(() => continueRender(wait));
  return (
    <>
      <Composition id="ClaudeWrapped" component={ClaudeWrapped} schema={wrappedSchema} defaultProps={defaultProps} durationInFrames={DURATION} fps={FPS} width={WIDTH} height={HEIGHT} />
      {/* One composition for every share image: `card` picks the design, `format` the size (story 9:16, post 4:5). */}
      <Composition
        id="ShareCard"
        component={ShareCard}
        schema={cardSchema}
        defaultProps={cardProps}
        durationInFrames={1}
        fps={FPS}
        width={formats.story.width}
        height={formats.story.height}
        calculateMetadata={({ props }) => ({ ...formats[props.format as keyof typeof formats] })}
      />
    </>
  );
};
