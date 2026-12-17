export const defaultAnimation = "reveal";

export function lineTransition(index: number, visible: boolean, duration = 1000, delayPerRow = 200) {
  return {
    transitionDelay: `${visible ? Math.max(0, delayPerRow) * index : 0}ms`,
    transitionDuration: `${Math.max(0, duration)}ms`,
  };
}

// Paint one frame with transitions disabled before revealing the new rows.
export function prepareAnimation(setReady: (ready: boolean) => void) {
  setReady(false);
  let frame = window.requestAnimationFrame(() => {
    frame = window.requestAnimationFrame(() => setReady(true));
  });
  return () => window.cancelAnimationFrame(frame);
}
