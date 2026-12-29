import { createEffect, createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import { applyMode, type Mode, saveMode, storedMode, watchSystemScheme } from "../theme/apply.ts";
import { ClipPlayer } from "./ClipPlayer.tsx";
import { CompareSlider } from "./CompareSlider.tsx";
import {
  CATEGORIES,
  categoryCounts,
  filterTracks,
  type PreviewCategory,
  type PreviewTrack,
  shortCommit,
} from "./model.ts";
import { ViewerCard } from "./ViewerCard.tsx";

const NEXT_MODE: Record<Mode, Mode> = { auto: "light", light: "dark", dark: "auto" };
const THEME_LABEL: Record<Mode, string> = {
  auto: "Theme: automatic",
  light: "Theme: light",
  dark: "Theme: dark",
};

const FOOTER_LINKS = [
  { href: "../", label: "Decompilation status" },
  { href: "https://github.com/raulcorreia7/bof3-status", label: "This site's source" },
  { href: "https://github.com/raulcorreia7/bof3-player", label: "Audio player" },
];

function initialCategory(): PreviewCategory {
  try {
    const param = new URLSearchParams(window.location.search).get("cat");
    if (param && (CATEGORIES as readonly string[]).includes(param)) {
      return param as PreviewCategory;
    }
  } catch {
    /* ignore malformed URL */
  }
  return "All";
}

export function PreviewsApp(props: { tracks: PreviewTrack[] }) {
  const [mode, setModeState] = createSignal<Mode>(storedMode());
  const [category, setCategory] = createSignal<PreviewCategory>(initialCategory());

  createEffect(() => {
    applyMode(mode());
  });

  const stopWatching = watchSystemScheme(() => {
    if (mode() === "auto") applyMode("auto");
  });
  onCleanup(stopWatching);

  const setMode = (next: Mode) => {
    setModeState(next);
    saveMode(next);
  };

  const selectCategory = (next: PreviewCategory) => {
    setCategory(next);
    try {
      const url = new URL(window.location.href);
      if (next === "All") url.searchParams.delete("cat");
      else url.searchParams.set("cat", next);
      window.history.replaceState(null, "", url.toString());
    } catch {
      /* ignore history restriction */
    }
  };

  const counts = createMemo(() => categoryCounts(props.tracks));
  const visibleTracks = createMemo(() => filterTracks(props.tracks, category()));

  return (
    <div class="mx-auto max-w-6xl px-4 pt-5 pb-16">
      <header>
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 class="text-2xl leading-tight font-bold max-sm:text-xl">
              Breath of Fire III visual previews
            </h1>
            <p class="mt-1 text-sm text-mute">
              Interactive before/after comparisons, animated clips, and 3D character studio builds
            </p>
          </div>
          <button type="button" class="btn" onClick={() => setMode(NEXT_MODE[mode()])}>
            {THEME_LABEL[mode()]}
          </button>
        </div>

        <nav class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" aria-label="Site">
          <a href="../">Decompilation status</a>
          <span class="font-medium text-ink" aria-current="page">Previews</span>
          <span class="text-mute">
            {props.tracks.length} tracks · {counts().All} items
          </span>
        </nav>

        <div
          class="mt-4 flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="Filter previews by category"
        >
          <For each={CATEGORIES}>
            {(tab) => {
              const count = () => counts()[tab];
              const active = () => category() === tab;
              return (
                <button
                  type="button"
                  role="tab"
                  class="btn inline-flex items-center gap-1.5"
                  aria-selected={active()}
                  aria-pressed={active()}
                  onClick={() => selectCategory(tab)}
                >
                  <span>{tab}</span>
                  <span class="rounded bg-track px-1.5 py-0.25 text-xs text-mute tabular-nums">
                    {count()}
                  </span>
                </button>
              );
            }}
          </For>
        </div>
      </header>

      <main id="content" class="mt-6 flex flex-col gap-8">
        <Show
          when={visibleTracks().length > 0}
          fallback={
            <div class="card py-8 text-center">
              <p class="text-base font-medium text-ink">
                No previews published under {category()} yet.
              </p>
              <p class="mt-1 text-sm text-mute">
                Tracks dropped into <code>public/previews/</code> and registered in{" "}
                <code>catalog.json</code> appear here automatically.
              </p>
              <button
                type="button"
                class="btn mt-4"
                onClick={() => selectCategory("All")}
              >
                Show all previews
              </button>
            </div>
          }
        >
          <For each={visibleTracks()}>
            {(track) => (
              <section id={track.id} class="flex flex-col gap-4">
                <div class="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
                  <div>
                    <h2 class="text-xl font-semibold text-ink">{track.title}</h2>
                    <Show when={track.summary}>
                      {(summary) => <p class="mt-0.5 text-sm text-mute">{summary()}</p>}
                    </Show>
                  </div>
                  <div class="flex flex-wrap items-center gap-2 text-xs text-mute">
                    <Show when={shortCommit(track.baseCommit) && shortCommit(track.commit)}>
                      <span class="rounded border border-line bg-card px-2 py-0.5 font-mono">
                        {shortCommit(track.baseCommit)}..{shortCommit(track.commit)}
                      </span>
                    </Show>
                    <Show when={track.overviewImage}>
                      {(overview) => (
                        <a href={overview()} target="_blank" rel="noreferrer" class="link">
                          Contact sheet WebP
                        </a>
                      )}
                    </Show>
                  </div>
                </div>

                <For each={track.entries.filter((entry) => entry.kind === "viewer")}>
                  {(entry) => <ViewerCard entry={entry} />}
                </For>

                <Show when={track.entries.some((entry) => entry.kind !== "viewer")}>
                  <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <For each={track.entries.filter((entry) => entry.kind !== "viewer")}>
                      {(entry) => (
                        <Show
                          when={entry.kind === "clip"}
                          fallback={<CompareSlider entry={entry} />}
                        >
                          <ClipPlayer entry={entry} />
                        </Show>
                      )}
                    </For>
                  </div>
                </Show>
              </section>
            )}
          </For>
        </Show>

        <footer class="mt-4 border-t border-line pt-4 text-sm text-mute">
          <p>
            Static visual verification bundles rendered from clean-room tools and remaster tracks.
          </p>
          <nav class="mt-2 flex flex-wrap gap-x-4 gap-y-1" aria-label="Project links">
            <For each={FOOTER_LINKS}>
              {(link) => <a class="text-ink hover:underline" href={link.href}>{link.label}</a>}
            </For>
          </nav>
          <p class="mt-2">
            A fan project, not affiliated with or endorsed by Capcom. Breath of Fire is a Capcom
            trademark. No game data is included.
          </p>
        </footer>
      </main>
    </div>
  );
}
