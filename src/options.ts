export type TxtrvlAnimation = "reveal" | "fade" | "slide-up" | "slide-left" | "blur" | "scale";

export interface TxtrvlOptions {
  text?: string;
  animation?: TxtrvlAnimation;
  duration?: number;
  delayPerRow?: number;
  onChange?: (isVisible: boolean) => void;
  scrollTrigger?: {
    root?: Element | null;
    offsetY?: number;
    disabled?: boolean;
    resetPolicy?: "no-reset" | "above" | "both";
    threshold?: number;
    delay?: number;
  };
  manualTrigger?: { isVisible: boolean };
}
