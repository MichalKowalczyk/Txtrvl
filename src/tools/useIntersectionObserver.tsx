import { useEffect, useRef, useState } from "react";
import type { TxtrvlOptions } from "../options";
import { observeVisibility } from "./observeVisibility";

export default function useIntersectionObserver(
  targetRef: React.RefObject<HTMLDivElement>,
  { root, offsetY, resetPolicy, delay, threshold, disabled }: NonNullable<TxtrvlOptions["scrollTrigger"]>,
  onChange: TxtrvlOptions["onChange"]
) {
  const [isIntersecting, setIntersecting] = useState(false);
  const visibleRef = useRef(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const target = targetRef.current;
    if (!target) return;
    return observeVisibility(target, { root, offsetY, resetPolicy, delay, threshold, disabled }, visibleRef.current, (visible) => {
      visibleRef.current = visible;
      setIntersecting(visible);
      onChangeRef.current?.(visible);
    });
  }, [root, offsetY, resetPolicy, delay, threshold, targetRef, disabled]);

  return disabled ? false : isIntersecting;
}
