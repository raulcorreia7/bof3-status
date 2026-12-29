import { createMemo, createSignal, For, Show } from "solid-js";
import type { PreviewEntry } from "./model.ts";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function CompareSlider(props: { entry: PreviewEntry }) {
  const [split, setSplit] = createSignal(50);
  const [pairIndex, setPairIndex] = createSignal(0);
  const [zoomed, setZoomed] = createSignal(false);
  let frameRef: HTMLDivElement | undefined;

  const activePair = createMemo(() => props.entry.pairs[pairIndex()] ?? props.entry.pairs[0]);

  const updateFromClientX = (clientX: number) => {
    if (!frameRef) return;
    const rect = frameRef.getBoundingClientRect();
    if (rect.width <= 0) return;
    setSplit(clamp(((clientX - rect.left) / rect.width) * 100, 0, 100));
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.currentTarget instanceof HTMLElement
      && event.currentTarget.setPointerCapture(event.pointerId);
    updateFromClientX(event.clientX);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.buttons === 0 && event.pointerType === "mouse") return;
    if (
      event.currentTarget instanceof HTMLElement
      && !event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      return;
    }
    updateFromClientX(event.clientX);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 1 : 5;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setSplit((v) => clamp(v - step, 0, 100));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setSplit((v) => clamp(v + step, 0, 100));
    } else if (event.key === "Home") {
      event.preventDefault();
      setSplit(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setSplit(100);
    }
  };

  const zoomStyle = createMemo(() => {
    const z = props.entry.zoom;
    if (!zoomed() || !z || z.kind !== "region") return undefined;
    return {
      transform: `scale(${z.scale})`,
      "transform-origin": `${(z.x * 100).toFixed(1)}% ${(z.y * 100).toFixed(1)}%`,
    };
  });

  return (
    <article class="card flex flex-col gap-3 p-4">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-base leading-snug font-semibold text-ink">{props.entry.title}</h3>
          <div class="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-mute">
            <span class="rounded border border-line bg-bg px-1.5 py-0.5 text-ink">
              {props.entry.category}
            </span>
            <Show when={props.entry.scene}>
              {(scene) => <code class="rounded bg-track px-1.5 py-0.5">{scene()}</code>}
            </Show>
            <Show when={props.entry.preset}>
              {(preset) => <code class="rounded bg-track px-1.5 py-0.5">{preset()}</code>}
            </Show>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <Show when={props.entry.pairs.length > 1}>
            <div class="flex flex-wrap gap-1" role="group" aria-label="Comparison baseline">
              <For each={props.entry.pairs}>
                {(pair, index) => (
                  <button
                    type="button"
                    class="btn px-2 py-0.5 text-xs"
                    aria-pressed={pairIndex() === index()}
                    onClick={() => setPairIndex(index())}
                  >
                    {pair.label}
                  </button>
                )}
              </For>
            </div>
          </Show>
          <Show when={props.entry.zoom}>
            {(zoom) => (
              <button
                type="button"
                class="btn px-2 py-0.5 text-xs"
                aria-pressed={zoomed()}
                onClick={() => setZoomed((v) => !v)}
              >
                {zoomed() ? "Reset zoom" : zoom().label}
              </button>
            )}
          </Show>
        </div>
      </div>

      <Show when={activePair()}>
        {(pair) => (
          <Show
            when={!(zoomed() && props.entry.zoom?.kind === "image" && props.entry.zoom.src)}
            fallback={
              <div class="relative overflow-hidden rounded-md border border-line bg-bg">
                <img
                  src={props.entry.zoom?.src}
                  alt={`${props.entry.title} zoom crop`}
                  class="block w-full object-contain"
                  loading="lazy"
                />
                <span class="pointer-events-none absolute top-2 left-2 rounded bg-black/75 px-2 py-0.5 text-xs font-medium text-white">
                  {props.entry.zoom?.label}
                </span>
              </div>
            }
          >
            <div
              ref={frameRef}
              role="slider"
              tabIndex={0}
              aria-label={`Compare ${props.entry.title}: ${pair().beforeLabel} versus ${pair().afterLabel}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(split())}
              aria-valuetext={`${Math.round(split())}% ${pair().beforeLabel}`}
              class="relative aspect-4/3 w-full touch-none overflow-hidden rounded-md border border-line bg-black select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onKeyDown={onKeyDown}
            >
              <img
                src={pair().afterSrc}
                alt={`${props.entry.title} (${pair().afterLabel})`}
                class="pointer-events-none block h-full w-full object-contain transition-transform duration-200"
                style={zoomStyle()}
                loading="lazy"
                draggable={false}
              />
              <div
                class="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ "clip-path": `inset(0 ${(100 - split()).toFixed(2)}% 0 0)` }}
              >
                <img
                  src={pair().beforeSrc}
                  alt={`${props.entry.title} (${pair().beforeLabel})`}
                  class="block h-full w-full object-contain transition-transform duration-200"
                  style={zoomStyle()}
                  loading="lazy"
                  draggable={false}
                />
              </div>
              <div
                class="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-white/90 shadow-[0_0_8px_rgba(0,0,0,0.85)]"
                style={{ left: `${split().toFixed(2)}%` }}
              >
                <div class="absolute top-1/2 left-1/2 flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-black/80 text-xs font-bold text-white shadow-md">
                  <span aria-hidden="true">&#8596;</span>
                </div>
              </div>
              <span class="pointer-events-none absolute top-2 left-2 z-10 rounded bg-black/75 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-xs">
                {pair().beforeLabel}
              </span>
              <span class="pointer-events-none absolute top-2 right-2 z-10 rounded bg-black/75 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-xs">
                {pair().afterLabel}
              </span>
              <Show when={zoomed()}>
                <span class="pointer-events-none absolute bottom-2 left-2 z-10 rounded bg-accent/90 px-2 py-0.5 text-xs font-semibold text-black">
                  {props.entry.zoom?.scale ?? 2}x zoom
                </span>
              </Show>
            </div>
          </Show>
        )}
      </Show>

      <Show when={props.entry.metrics.length > 0 || props.entry.settings.length > 0}>
        <div class="flex flex-col gap-2 border-t border-line pt-2.5 text-xs">
          <Show when={props.entry.metrics.length > 0}>
            <div class="flex flex-wrap gap-1.5">
              <For each={props.entry.metrics}>
                {(metric) => (
                  <span class="inline-flex items-baseline gap-1 rounded border border-line bg-bg px-2 py-0.5 tabular-nums">
                    <span class="text-mute">{metric.label}:</span>
                    <strong class="font-medium text-ink">{metric.value}</strong>
                  </span>
                )}
              </For>
            </div>
          </Show>
          <Show when={props.entry.settings.length > 0}>
            <div class="flex flex-wrap gap-x-3 gap-y-1 text-mute">
              <For each={props.entry.settings}>
                {(item) => (
                  <span>
                    {item.label}: <code class="text-ink">{item.value}</code>
                  </span>
                )}
              </For>
            </div>
          </Show>
        </div>
      </Show>
    </article>
  );
}
