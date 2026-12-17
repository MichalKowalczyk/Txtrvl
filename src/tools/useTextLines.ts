import { CSSProperties, RefObject, useEffect, useLayoutEffect, useState } from "react";
import { observeTextLines, type TextLine } from "./observeTextLines";

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const useTextLines = (sourceRef: RefObject<HTMLDivElement>, text: string, className: string, style?: CSSProperties) => {
  const [lines, setLines] = useState<TextLine[]>([]);

  useBrowserLayoutEffect(() => {
    const source = sourceRef.current;
    if (!source) return;
    return observeTextLines(source, setLines);
  }, [sourceRef, text, className, style]);

  return lines;
};

export default useTextLines;
