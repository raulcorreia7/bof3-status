import { For, Show } from "solid-js";
import type { PreviewEntry } from "./model.ts";

export function ViewerCard(props: { entry: PreviewEntry }) {
  return (
    <article class="card flex flex-col gap-4 p-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 class="text-lg font-semibold text-ink">{props.entry.title}</h3>
          <div class="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-mute">
            <span class="rounded border border-line bg-bg px-1.5 py-0.5 text-ink">
              {props.entry.category}
            </span>
            <For each={props.entry.metrics}>
              {(metric) => (
                <span class="inline-flex items-baseline gap-1 rounded border border-line bg-bg px-2 py-0.5 tabular-nums">
                  <span class="text-mute">{metric.label}:</span>
                  <strong class="font-medium text-ink">{metric.value}</strong>
                </span>
              )}
            </For>
          </div>
        </div>
        <Show when={props.entry.viewerSrc}>
          {(viewerSrc) => (
            <a
              class="btn border-accent text-accent"
              href={viewerSrc()}
              target="_blank"
              rel="noreferrer"
            >
              Open full studio
            </a>
          )}
        </Show>
      </div>

      <Show when={props.entry.viewerSrc}>
        {(viewerSrc) => (
          <div class="overflow-hidden rounded-md border border-line bg-[#0a0d12]">
            <iframe
              src={viewerSrc()}
              title={props.entry.title}
              class="block h-[540px] w-full border-0 max-md:h-[420px]"
              loading="lazy"
            />
          </div>
        )}
      </Show>

      <Show when={props.entry.renders.length > 0}>
        <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
          <For each={props.entry.renders}>
            {(board) => (
              <figure class="overflow-hidden rounded-md border border-line bg-bg">
                <a href={board.src} target="_blank" rel="noreferrer" class="block">
                  <img
                    src={board.src}
                    alt={board.title}
                    class="block w-full object-cover transition-opacity hover:opacity-95"
                    loading="lazy"
                  />
                </a>
                <figcaption class="flex items-center justify-between border-t border-line px-3 py-2 text-xs text-mute">
                  <span class="font-medium text-ink">{board.title}</span>
                  <a href={board.src} target="_blank" rel="noreferrer" class="link">
                    Open WebP
                  </a>
                </figcaption>
              </figure>
            )}
          </For>
        </div>
      </Show>
    </article>
  );
}
