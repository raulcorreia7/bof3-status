import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
  For,
  lazy,
  on,
  onCleanup,
  Show,
} from "solid-js";
import {
  chartRef,
  gameImageTree,
  type MapNode,
  overviewTree,
  treemapOption,
} from "../charts/treemap.ts";
import { PAGE_STEP } from "../model/browse.ts";
import { bytes, number, percent, plural } from "../model/format.ts";
import { HOME, type Route } from "../model/route.ts";
import { codeCounts, STATUS } from "../model/status.ts";
import { usePage, useViewport } from "../state.ts";
import type { Code, Group, Target } from "../types.ts";
import type { ChartClick } from "./Chart.tsx";
import { Jump, Meter, sdkVersion, StatusChip, StatusKey } from "./ui.tsx";

const Chart = lazy(() => import("./Chart.tsx"));

export function pageTitle(page: ReturnType<typeof usePage>): string | null {
  const v = page.route.view;
  if (v.type === "part") return page.model.groups.find((g) => g.key === v.key)?.label ?? v.key;
  if (v.type === "image") return page.model.targetById.get(v.id)?.name ?? v.id;
  return null;
}

function keyItems(code: Code, targets: Target[], sdkColor: string) {
  const items = codeCounts(code).map(([k, count]) => ({
    label: STATUS[k].label,
    color: STATUS[k].color,
    sub: plural(count, "function"),
  }));
  const sdk = targets.flatMap((t) => t.functions.filter((fn) => fn.type === "sdk"));
  if (sdk.length) {
    items.push({
      label: `SDK: linked from PsyQ ${sdkVersion(sdk)} objects, not decompiled`,
      color: sdkColor,
      sub: `${plural(sdk.length, "unit")} · ${bytes(sdk.reduce((s, fn) => s + fn.bytes, 0))}`,
    });
  }
  return items;
}

export function GamePageView() {
  const page = usePage();
  let heading: HTMLHeadingElement | undefined;
  const group = createMemo(() => {
    const v = page.route.view;
    return v.type === "part" ? page.model.groups.find((g) => g.key === v.key) ?? null : null;
  });
  const target = createMemo(() => {
    const v = page.route.view;
    return v.type === "image" ? page.model.targetById.get(v.id) ?? null : null;
  });
  const title = () => pageTitle(page) ?? "";
  createEffect(on(title, () => heading?.focus({ preventScroll: true })));

  const crumbs = (): { label: string; to: Partial<Route>; scroll?: string }[] => {
    const home = { label: "Parts of the game", to: { view: HOME.view }, scroll: "map" };
    const t = target();
    return t
      ? [
        home,
        { label: t.groupLabel, to: { view: { type: "part", key: t.group } } },
        { label: t.name, to: {} },
      ]
      : [home, { label: title(), to: {} }];
  };
  const code = () => group()?.code ?? target()?.code ?? null;
  const line = () => {
    const g = group();
    if (g) {
      const n = g.targets.filter((t) => t.code.functions).length;
      return `${number(g.code.exact)} of ${plural(g.code.functions, "function")} · ${
        bytes(g.code.bytes)
      } · ${plural(n, "image")}`;
    }
    const t = target();
    return t
      ? `${number(t.code.exact)} of ${plural(t.code.functions, "function")} · ${
        bytes(t.code.bytes)
      }`
      : "";
  };

  return (
    <section class="mt-6" aria-labelledby="page-title">
      <nav class="text-sm" aria-label="Breadcrumb">
        <For each={crumbs()}>
          {(crumb, i) => (
            <>
              {i() > 0 ? <span class="text-mute" aria-hidden="true">›</span> : null}
              {i() < crumbs().length - 1
                ? <Jump to={crumb.to} scroll={crumb.scroll}>{crumb.label}</Jump>
                : <span aria-current="page">{crumb.label}</span>}
            </>
          )}
        </For>
      </nav>
      <div class="mt-1 flex flex-wrap items-baseline gap-x-3">
        <h2
          id="page-title"
          ref={heading}
          tabIndex={-1}
          class="text-xl font-semibold break-words focus:outline-none"
        >
          {title()}
        </h2>
        <Show when={code()}>
          {(c) => (
            <span class="text-2xl font-bold tabular-nums">
              {`${percent(c().exactBytes, c().bytes, 3)}%`}
            </span>
          )}
        </Show>
        <span class="text-sm text-mute">by code size</span>
        <span class="text-sm text-mute tabular-nums">{line()}</span>
      </div>
      <Show when={!code()}>
        <p class="my-2">
          {page.route.view.type === "part"
            ? "This part of the game is not in the data."
            : "This image is not in the data. It may have been renamed since this link was made."}
        </p>
      </Show>
      <Show when={group()?.note}>{(note) => <p class="text-sm text-mute">{note()}</p>}</Show>
      <Show when={code()}>
        {(c) => (
          <>
            <Meter code={c()} aria={line()} by="bytes" class="my-2 h-3.5" />
            <StatusKey
              items={keyItems(
                c(),
                group()?.targets ?? (target() ? [target()!] : []),
                page.tokens.sdk,
              )}
            />
          </>
        )}
      </Show>
      <Show when={group()}>{(g) => <Images group={g()} />}</Show>
      <Show when={target()}>{(t) => <Functions target={t()} />}</Show>
    </section>
  );
}

function Images(props: { group: Group }) {
  const page = usePage();
  const viewport = useViewport();
  const images = () => props.group.targets.filter((t) => t.code.functions > 0);
  const tree = createMemo(() => {
    const inner = Math.max(280, Math.min(viewport.width() - 32, 992));
    const width = viewport.width() >= 1024 ? Math.round((inner * 1.55) / 2.55) : inner;
    return overviewTree(
      page.model,
      page.tokens,
      "image",
      width,
      viewport.narrow() ? 420 : 620,
      props.group.key,
    );
  });
  return (
    <div class="mt-4 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      <Canvas tree={tree} label={`${props.group.label}: images by code size`} />
      <section class="card min-w-0 p-3" aria-label="Images">
        <h3 class="font-semibold">Images</h3>
        <ul class="mt-2 max-h-[32rem] space-y-1 overflow-y-auto">
          <For each={images()}>
            {(image) => (
              <li>
                <Jump
                  to={{ view: { type: "image", id: image.id }, fn: null, f: null }}
                  class="flex min-h-11 items-center rounded border border-line px-2.5 py-1.5 text-ink hover:border-accent hover:no-underline sm:min-h-0 sm:px-2"
                >
                  {image.name} · {percent(image.code.exactBytes, image.code.bytes, 1)}%
                </Jump>
              </li>
            )}
          </For>
        </ul>
      </section>
    </div>
  );
}

function Functions(props: { target: Target }) {
  const page = usePage();
  const [limit, setLimit] = createSignal(PAGE_STEP);
  const functions = createMemo(() => props.target.functions.filter((fn) => fn.type === "game"));
  const tree = createMemo(() => gameImageTree(props.target, page.tokens));
  createEffect(on(() => props.target.id, () => setLimit(PAGE_STEP), { defer: true }));
  const heading = () => `Functions (${number(functions().length)})`;
  return (
    <div class="mt-4 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      <div class="min-w-0">
        <Canvas
          tree={tree}
          label={`${props.target.name}: treemap of ${plural(functions().length, "function")}`}
        />
      </div>
      <section class="card min-w-0 p-3" aria-label={heading()}>
        <h3 class="font-semibold">{heading()}</h3>
        <Show
          when={functions().length}
          fallback={<p class="mt-2 text-sm text-mute">The report lists no functions here yet.</p>}
        >
          <ul class="mt-2 max-h-[32rem] space-y-1 overflow-y-auto">
            <For each={functions().slice(0, limit())}>
              {(fn) => (
                <li>
                  <Jump
                    to={{ fn: fn.unit, f: fn.id }}
                    class={`block min-h-11 rounded border px-2.5 py-1.5 text-ink hover:border-accent hover:no-underline sm:min-h-0 sm:px-2 ${
                      page.route.fn === fn.unit ? "border-accent bg-track" : "border-line bg-card"
                    }`}
                    aria-current={page.route.fn === fn.unit}
                  >
                    <span class="flex justify-between gap-2">
                      <b class="min-w-0 truncate">{fn.name}</b>
                      <span class="text-xs whitespace-nowrap text-mute">{bytes(fn.bytes)}</span>
                    </span>
                    <span class="flex flex-wrap items-center justify-between gap-x-2 text-xs text-mute">
                      <code>{fn.addr || "-"}</code>
                      <StatusChip status={fn.status} />
                    </span>
                  </Jump>
                </li>
              )}
            </For>
          </ul>
        </Show>
        <Show when={functions().length > limit()}>
          <button type="button" class="link mt-2" onClick={() => setLimit(limit() + PAGE_STEP)}>
            {`Show ${number(Math.min(PAGE_STEP, functions().length - limit()))} more`}
          </button>
        </Show>
      </section>
    </div>
  );
}

function Canvas(props: { tree: Accessor<MapNode>; label: string }) {
  const page = usePage();
  const viewport = useViewport();
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  const [calm, setCalm] = createSignal(query.matches);
  const update = () => setCalm(query.matches);
  query.addEventListener("change", update);
  onCleanup(() => query.removeEventListener("change", update));
  const option = createMemo(() => treemapOption(props.tree(), page.tokens));
  const onClick = (params: ChartClick) => {
    const ref = chartRef(params);
    if (ref?.type === "fn") page.go({ fn: ref.id, f: ref.f ?? null });
    else if (ref?.type === "image") {
      page.go({ view: { type: "image", id: ref.id }, fn: null, f: null });
    }
  };
  return (
    <Chart
      option={option()}
      height={viewport.narrow() ? 420 : 620}
      label={props.label}
      onClick={onClick}
      crossfade={!calm()}
      replace
    />
  );
}
