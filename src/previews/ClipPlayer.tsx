import { createSignal, For, Show } from "solid-js";
import type { PreviewEntry } from "./model.ts";

const isVideoSrc = (src: string) => /\.(mp4|webm|ogg)$/i.test(src);

export function ClipPlayer(props: { entry: PreviewEntry }) {
  const [paused, setPaused] = createSignal(false);
  const src = () => props.entry.clipSrc ?? "";
  const isVideo = () => isVideoSrc(src());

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
        <div class="flex items-center gap-1.5">
          <Show when={!isVideo() && props.entry.posterSrc}>
            <button
              type="button"
              class="btn px-2 py-0.5 text-xs"
              aria-pressed={paused()}
              onClick={() => setPaused((v) => !v)}
            >
              {paused() ? "Play clip" : "Pause"}
            </button>
          </Show>
          <Show when={src()}>
            {(href) => (
              <a class="btn px-2 py-0.5 text-xs" href={href()} target="_blank" rel="noreferrer">
                Open clip
              </a>
            )}
          </Show>
        </div>
      </div>

      <div class="relative aspect-4/3 w-full overflow-hidden rounded-md border border-line bg-black">
        <Show
          when={isVideo()}
          fallback={
            <img
              src={paused() && props.entry.posterSrc ? props.entry.posterSrc : src()}
              alt={props.entry.title}
              class="block h-full w-full object-contain"
              loading="lazy"
            />
          }
        >
          <video
            src={src()}
            poster={props.entry.posterSrc}
            controls
            loop
            muted
            playsinline
            class="block h-full w-full object-contain"
          />
        </Show>
        <Show when={!isVideo()}>
          <span class="pointer-events-none absolute top-2 left-2 rounded bg-black/75 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-xs">
            {paused() ? "Paused" : "Animated WebP"}
          </span>
        </Show>
      </div>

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
