import "./Txtrvl/Txtrvl.scss";
import type { TxtrvlOptions } from "./options";
import { observeTextLines, type TextLine } from "./tools/observeTextLines";
import { observeVisibility } from "./tools/observeVisibility";
import { defaultAnimation, lineTransition, prepareAnimation } from "./tools/prepareAnimation";

export type { TxtrvlAnimation, TxtrvlOptions } from "./options";

export interface TxtrvlInstance {
  update(options: TxtrvlOptions): void;
  show(): void;
  hide(): void;
  replay(): void;
  destroy(): void;
}

const instances = new WeakMap<HTMLElement, TxtrvlInstance>();

function span(className: string, text?: string) {
  const element = document.createElement("span");
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createRow(line: TextLine, text: string) {
  const row = span("tailWrapper");
  row.style.top = `${line.top}px`;
  row.style.height = `${line.height}px`;
  const tail = span("tail");
  const copy = span(line.context ? "trailsText trailsCopy" : "trailsText trailsCopy trailsIsolated");
  copy.style.top = `${(line.context ? 0 : line.textTop) - line.top}px`;
  if (!line.context) copy.style.left = `${line.left}px`;
  if (line.context) copy.append(span("trailsContext", text.slice(0, line.start)));
  copy.append(span("trailsLine", text.slice(line.start, line.end)));
  if (line.context) copy.append(span("trailsContext", text.slice(line.end)));
  tail.append(copy);
  row.append(tail);
  return { row, tail };
}

export function create(target: string | HTMLElement, options: TxtrvlOptions = {}): TxtrvlInstance {
  const element = typeof target === "string" ? document.querySelector(target) : target;
  if (!(element instanceof HTMLElement)) throw new TypeError("Txtrvl requires an HTML element or a matching selector.");

  const existing = instances.get(element);
  if (existing) {
    existing.update(options);
    return existing;
  }

  // Keep the host and its attributes intact, including changes made while mounted.
  const original = Array.from(element.childNodes);
  const originalText = element.textContent ?? "";
  const wrapper = span("trailsWrapper");
  const content = span("trailsText trailsContent");
  const source = span("trailsSource");
  const overlay = span("trailsOverlay");
  overlay.setAttribute("aria-hidden", "true");
  content.append(source, overlay);
  wrapper.append(content);
  element.replaceChildren(wrapper);

  let settings: TxtrvlOptions = {};
  let rows: ReturnType<typeof createRow>[] = [];
  let ready = false;
  let inView = false;
  let visibilityOverride: boolean | undefined;
  let destroyed = false;
  let stopMeasuring: (() => void) | undefined;
  let stopObserving: (() => void) | undefined;
  let cancelPreparation: (() => void) | undefined;

  function syncRows() {
    const triggered = inView || settings.manualTrigger?.isVisible === true;
    const visible = ready && (visibilityOverride ?? triggered);
    rows.forEach(({ row, tail }, index) => {
      row.classList.toggle("isOpen", visible);
      Object.assign(tail.style, lineTransition(index, visible, settings.duration, settings.delayPerRow));
    });
  }

  // An imperative command wins until the next trigger change.
  function setVisible(visible: boolean) {
    if (destroyed) return;
    visibilityOverride = visible;
    syncRows();
  }

  function replay() {
    if (destroyed) return;
    cancelPreparation?.();
    cancelPreparation = prepareAnimation((value) => {
      ready = value;
      wrapper.classList.toggle("isPreparing", !ready);
      syncRows();
    });
  }

  function update(changes: TxtrvlOptions) {
    if (destroyed) return;
    const initial = !stopMeasuring;
    const previous = settings;
    settings = { ...previous, ...changes };
    if ("manualTrigger" in changes || "scrollTrigger" in changes) visibilityOverride = undefined;
    const text = settings.text ?? originalText;
    const textChanged = initial || text !== source.textContent;
    const animation = settings.animation ?? defaultAnimation;
    if (textChanged || animation !== wrapper.dataset.animation) {
      wrapper.dataset.animation = animation;
      replay();
    } else {
      syncRows();
    }

    if (textChanged) {
      stopMeasuring?.();
      source.textContent = text;
      stopMeasuring = observeTextLines(content, (lines) => {
        rows = lines.map((line) => createRow(line, text));
        overlay.replaceChildren(...rows.map(({ row }) => row));
        wrapper.classList.toggle("isMeasured", rows.length > 0);
        syncRows();
      });
    }
    if (initial || previous.scrollTrigger !== settings.scrollTrigger) {
      stopObserving?.();
      stopObserving = observeVisibility(wrapper, settings.scrollTrigger ?? {}, inView, (visible) => {
        inView = visible;
        visibilityOverride = undefined;
        syncRows();
        settings.onChange?.(visible);
      });
    }
  }

  const instance: TxtrvlInstance = {
    update,
    show: () => setVisible(true),
    hide: () => setVisible(false),
    replay,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelPreparation?.();
      stopMeasuring?.();
      stopObserving?.();
      instances.delete(element);
      element.replaceChildren(...original);
    },
  };
  instances.set(element, instance);
  try {
    update(options);
  } catch (error) {
    instance.destroy();
    throw error;
  }
  return instance;
}
