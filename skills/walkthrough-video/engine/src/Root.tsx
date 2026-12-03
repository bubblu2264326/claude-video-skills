import React from "react";
import { Composition } from "remotion";
import { Walkthrough, Props, emptyProps } from "./Walkthrough";

export const Root: React.FC = () => (
  <Composition
    id="Walkthrough"
    component={Walkthrough as unknown as React.FC<Record<string, unknown>>}
    defaultProps={emptyProps as unknown as Record<string, unknown>}
    durationInFrames={90}
    fps={30}
    width={1920}
    height={1080}
    calculateMetadata={({ props }) => {
      const p = props as unknown as Props;
      return { durationInFrames: Math.max(1, p.durationInFrames), fps: p.fps, width: p.width, height: p.height };
    }}
  />
);
