"use client";

import "./Txtrvl.scss";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { TxtrvlOptions } from "../options";
import { defaultAnimation, lineTransition, prepareAnimation } from "../tools/prepareAnimation";
import useIntersectionObserver from "../tools/useIntersectionObserver";
import useTextLines from "../tools/useTextLines";

export type { TxtrvlAnimation } from "../options";

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface TxtrvlProps extends TxtrvlOptions {
  text: string;
  style?: React.CSSProperties;
  className?: string;
}

const Txtrvl = ({
  text,
  animation = defaultAnimation,
  manualTrigger,
  duration,
  delayPerRow,
  className = "",
  style,
  onChange,
  scrollTrigger = {},
}: TxtrvlProps): React.ReactElement => {
  const ref = useRef<HTMLDivElement>(null);
  const sourceRef = useRef<HTMLDivElement>(null);
  const lines = useTextLines(sourceRef, text, className, style);
  const [animationReady, setAnimationReady] = useState(false);
  const observerIsVisible = useIntersectionObserver(ref, scrollTrigger, onChange);

  useBrowserLayoutEffect(() => prepareAnimation(setAnimationReady), [text, animation]);

  const isRevealed = animationReady && (observerIsVisible || manualTrigger?.isVisible === true);

  return (
    <div ref={ref} className={`trailsWrapper${lines.length ? " isMeasured" : ""}${animationReady ? "" : " isPreparing"} ${className}`} style={style} data-animation={animation}>
      <div ref={sourceRef} className="trailsText trailsContent">
        <span className="trailsSource">{text}</span>
        <div className="trailsOverlay" aria-hidden="true">
          {lines.map((line, index) => (
            <div key={index} className={`tailWrapper${isRevealed ? " isOpen" : ""}`} style={{ top: line.top, height: line.height }}>
              <div className="tail" style={lineTransition(index, isRevealed, duration, delayPerRow)}>
                <div className={`trailsText trailsCopy${line.context ? "" : " trailsIsolated"}`} style={line.context
                  ? { top: -line.top }
                  : { top: line.textTop - line.top, left: line.left }}>
                  {line.context && <span className="trailsContext">{text.slice(0, line.start)}</span>}
                  <span className="trailsLine">{text.slice(line.start, line.end)}</span>
                  {line.context && <span className="trailsContext">{text.slice(line.end)}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Txtrvl;
