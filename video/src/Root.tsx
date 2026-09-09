import React from "react";
import { Composition } from "remotion";
import { FPS } from "./brand";
import { Twitter } from "./Twitter";
import { Vertical } from "./Vertical";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Twitter"
      component={Twitter}
      durationInFrames={900}
      fps={FPS}
      width={1920}
      height={1080}
    />
    <Composition
      id="Vertical"
      component={Vertical}
      durationInFrames={660}
      fps={FPS}
      width={1080}
      height={1920}
    />
  </>
);
