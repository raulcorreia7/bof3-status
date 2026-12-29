import { createEffect, createMemo, For, type JSX, lazy, onMount, Show } from "solid-js";
import { scrollToSection } from "../browser.ts";
import { chartRef, overviewTree, treemapOption } from "../charts/treemap.ts";
import { bytes, bytesOf, number, percent, plural, sourceLine } from "../model/format.ts";
import { HOME, sectionOfHash, SECTIONS } from "../model/route.ts";
import { STATUS } from "../model/status.ts";
import { createPage, PageProvider, usePage, useViewport } from "../state.ts";
import type { Mode } from "../theme/apply.ts";
import type { Model } from "../types.ts";
import { FunctionSearch } from "./Basic.tsx";
import type { ChartClick } from "./Chart.tsx";
import { Domains } from "./Domains.tsx";
import { GamePageView, pageTitle } from "./GamePage.tsx";
import { Inspector } from "./Inspector.tsx";
import { Chip, Jump, Meter, sdkVersion } from "./ui.tsx";

const Chart = lazy(() => import("./Chart.tsx"));

const NEXT_MODE: Record<Mode, Mode> = { auto: "light", light: "dark", dark: "auto" };
const THEME_LABEL: Record<Mode, string> = {
  auto: "Theme: automatic",
  light: "Theme: light",
  dark: "Theme: dark",
};

const METHOD_POINTS = [
  "A function counts as rebuilt in C only when its fuzzy match is exactly 100 percent: the C source compiles to the same bytes as the original game code.",
  "A draft in C compiles but still differs from the original. It has a match below 100 percent and does not count as rebuilt.",
  "Percentages come in two forms: by function count and by code bytes. Bytes weigh a large function more than a small one.",
  "The PsyQ SDK and hand-written assembly are not game work. They stay out of every game code figure.",
  "objdiff produces the report from the decompilation build; this page only reads it.",
];

const FOOTER_LINKS = [
  { href: "https://github.com/raulcorreia7/bof3-status", label: "This site's source" },
  { href: "https://github.com/raulcorreia7/bof3-player", label: "Audio player" },
];

export function App(props: { model: Model }) {
  const page = createPage(props.model);
  return (
    <PageProvider value={page}>
      <Layout />
    </PageProvider>
  );
}

function Layout() {
  const page = usePage();
  createEffect(() => {
    const view = pageTitle(page) ?? (page.route.q ? "Find a function" : null);
    document.title = view
      ? `${view} · Breath of Fire III decompilation status`
      : "Breath of Fire III decompilation status";
  });
  onMount(() => {
    const section = sectionOfHash(window.location.hash) ?? (page.route.q ? "find" : null);
    if (section) requestAnimationFrame(() => scrollToSection(section, false));
  });
  const skipToContent = (event: MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    document.getElementById("content")?.focus();
  };
  return (
    <>
      <a
        class="absolute top-0 -left-250 z-30 bg-card px-3 py-2 focus:top-2 focus:left-2"
        href="#content"
        onClick={skipToContent}
      >
        Skip to the content
      </a>
      <div class="flex items-start">
        <div
          class={`mx-auto max-w-5xl min-w-0 flex-1 px-4 pt-5 pb-[max(4rem,env(safe-area-inset-bottom))] ${
            page.route.fn ? "max-xl:pb-[64vh]" : ""
          }`}
        >
          <Header />
          <main id="content" tabIndex={-1} class="min-w-0 focus:outline-none">
            <Show when={page.route.view.type !== "home"} fallback={<Sections />}>
              <GamePageView />
            </Show>
            <footer class="mt-10 border-t border-line pt-4 text-sm text-mute">
              <p>
                Generated from the objdiff report; the page and the picture hold the same numbers.
              </p>
              <nav class="mt-2 flex flex-wrap gap-x-4 gap-y-1" aria-label="Project links">
                <For each={FOOTER_LINKS}>
                  {(l) => <a class="text-ink hover:underline" href={l.href}>{l.label}</a>}
                </For>
              </nav>
              <p class="mt-2">
                A fan project, not affiliated with or endorsed by Capcom. Breath of Fire is a Capcom
                trademark. No game data is included.
              </p>
            </footer>
          </main>
        </div>
        <Inspector />
      </div>
    </>
  );
}

function Header() {
  const page = usePage();
  return (
    <header>
      <div class="flex flex-wrap items-start justify-between gap-2.5 sm:gap-3">
        <h1 class="text-2xl leading-tight font-bold max-sm:text-xl">
          <Jump class="text-ink hover:no-underline" to={{ view: HOME.view }}>
            Breath of Fire III decompilation
          </Jump>
        </h1>
        <button type="button" class="btn" onClick={() => page.setMode(NEXT_MODE[page.mode])}>
          {THEME_LABEL[page.mode]}
        </button>
      </div>
      <p class="mt-1 text-sm text-mute">US release (SLUS_004.22)</p>
      <nav
        class="mt-3 flex flex-wrap gap-x-4 gap-y-0.5 text-sm sm:gap-y-1"
        aria-label="Sections"
      >
        <For each={SECTIONS}>
          {(section) => (
            <Jump to={{ view: HOME.view }} scroll={section.id}>
              {section.title}
            </Jump>
          )}
        </For>
      </nav>
      <Show when={sourceLine(page.model.source)}>
        {(line) => (
          <p class="mt-2 text-sm text-mute">
            Data from {line().name}{" "}
            <a class="text-ink hover:underline" href={line().href}>
              <code>{line().sha}</code>
            </a>{" "}
            · <time datetime={line().iso}>{line().date}</time>
          </p>
        )}
      </Show>
    </header>
  );
}

function Sections() {
  const page = usePage();
  const code = () => page.model.code;
  const cards = () => [
    {
      id: "game",
      title: "Game functions",
      big: `${percent(code().exact, code().functions, 3)}%`,
      sub: `${number(code().exact)} of ${number(code().functions)} rebuilt in C`,
    },
    {
      id: "game-bytes",
      title: "Game code by size",
      big: `${percent(code().exactBytes, code().bytes, 3)}%`,
      sub: `${bytesOf(code().exactBytes, code().bytes)} rebuilt in C`,
    },
  ];
  const sdkStats = createMemo(() => {
    const linked = { units: 0, bytes: 0 };
    const split = { units: 0, bytes: 0 };
    for (const fn of page.model.functions) {
      if (fn.type !== "sdk") continue;
      const side = fn.tier === "object" ? linked : fn.tier === "assembly" ? split : null;
      if (!side) continue;
      side.units += 1;
      side.bytes += fn.bytes;
    }
    return { linked, split, version: sdkVersion(page.model.functions) };
  });

  return (
    <>
      <Section id="map" title="Parts of the game">
        <p class="mt-2 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm">
          <For each={cards()}>
            {(card) => (
              <span>
                <span class="text-mute">{card.title}</span>{" "}
                <b class="text-xl tabular-nums" style={{ color: STATUS.pure.color }}>{card.big}</b>
              </span>
            )}
          </For>
        </p>
        <p class="my-1 text-sm text-mute">
          Select a part or image to explore its functions.{" "}
          <Jump to={{ view: HOME.view }} scroll="parts">Explore the parts</Jump>.
        </p>
        <p class="text-sm text-mute">
          An image is one game executable or one overlay file; slot N is its place in the EMI
          archive.
        </p>
        <HomeMap />
      </Section>

      <Section id="overview" title="How far along?">
        <div class="mt-2.5 grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-4">
          <For each={cards()}>
            {(card) => (
              <div class="card" data-card={card.id}>
                <div class="text-sm">{card.title}</div>
                <div
                  class="text-4xl leading-tight font-bold tabular-nums"
                  style={{ color: STATUS.pure.color }}
                >
                  {card.big}
                </div>
                <div class="text-sm text-mute">{card.sub}</div>
              </div>
            )}
          </For>
        </div>
        <div class="mt-3 text-sm text-mute">By functions</div>
        <Meter
          code={code()}
          aria={`Game code, By functions: ${number(code().exact)} of ${
            number(code().functions)
          } rebuilt in C`}
          class="mt-1 mb-3 h-3.5"
        />
        <div class="mt-3 text-sm text-mute">By code bytes</div>
        <Meter
          code={code()}
          by="bytes"
          aria={`Game code, By code bytes: ${
            bytesOf(code().exactBytes, code().bytes)
          } rebuilt in C`}
          class="mt-1 mb-3 h-3.5"
        />
      </Section>

      <Section id="find" title="Find a function">
        <FunctionSearch />
      </Section>

      <Section id="method" title="How progress is measured">
        <ul class="my-2 list-disc space-y-1 pl-5 text-sm">
          <For each={METHOD_POINTS}>{(point) => <li>{point}</li>}</For>
        </ul>
      </Section>

      <Section id="parts" title="Explore the parts">
        <Domains />
      </Section>

      <Section id="sdk" title="PsyQ SDK">
        <p class="my-1 text-sm">
          {`Linked from PsyQ ${sdkStats().version} objects: ${
            plural(sdkStats().linked.units, "unit")
          }, ${bytes(sdkStats().linked.bytes)}. SDK, split assembly: ${
            plural(sdkStats().split.units, "unit")
          }, ${
            bytes(sdkStats().split.bytes)
          }. This is not game work: it is left out of every game code figure.`}
        </p>
        <p class="my-1 text-sm">
          {`Image size: ${bytes(page.model.game.bytes)} of game code, ${
            bytes(page.model.sdk.bytes)
          } of SDK code and ${bytes(page.model.hand.bytes)} of hand-written assembly make ${
            bytes(page.model.game.bytes + page.model.sdk.bytes + page.model.hand.bytes)
          } in all.`}
        </p>
        <p class="my-1 text-sm">
          <b>Hand-written assembly:</b>{" "}
          {`${number(page.model.hand.done)} of ${
            number(page.model.hand.count)
          } functions match exactly. Neither counts in the game code figures.`}
        </p>
        <p class="mt-2 text-sm text-mute">
          Get the <a href="report.json">report</a> or the <a href="progress.png">full picture</a>.
        </p>
      </Section>
    </>
  );
}

function HomeMap() {
  const page = usePage();
  const viewport = useViewport();
  const chartHeight = () => (viewport.narrow() ? 420 : 540);
  const option = createMemo(() =>
    treemapOption(
      overviewTree(
        page.model,
        page.tokens,
        page.route.by,
        Math.min(viewport.width() - 32, 992),
        chartHeight(),
      ),
      page.tokens,
    )
  );
  const onClick = (params: ChartClick) => {
    const ref = chartRef(params);
    if (ref?.type === "part") page.go({ view: { type: "part", key: ref.id }, fn: null, f: null });
    else if (ref?.type === "image") {
      page.go({ view: { type: "image", id: ref.id }, fn: null, f: null });
    } else if (ref?.type === "sdk") page.go({ view: HOME.view }, false, "sdk");
  };
  return (
    <>
      <div class="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Map view">
        <button
          type="button"
          class="btn"
          aria-pressed={page.route.by === "part"}
          onClick={() => page.go({ by: "part" }, true)}
        >
          By game part
        </button>
        <button
          type="button"
          class="btn"
          aria-pressed={page.route.by === "image"}
          onClick={() => page.go({ by: "image" }, true)}
        >
          By image
        </button>
      </div>
      <ul class="my-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <li>Block size: code bytes · Shade: percentage rebuilt in C by code size</li>
        <li>
          <Chip color={page.tokens.sdk} />
          PsyQ SDK (linked)
        </li>
      </ul>
      <Chart
        option={option()}
        height={chartHeight()}
        label="Treemap of game parts and images, with linked PsyQ SDK code"
        onClick={onClick}
        replace
      />
    </>
  );
}

function Section(props: { id: string; title: string; children: JSX.Element }) {
  return (
    <section
      id={props.id}
      class="mt-6 scroll-mt-3 focus:outline-none"
      aria-labelledby={`${props.id}-title`}
      tabindex="-1"
    >
      <h2 id={`${props.id}-title`} class="mb-1 text-xl font-semibold">
        {props.title}
      </h2>
      {props.children}
    </section>
  );
}
