import { createEffect, createMemo, For, type JSX, on, onCleanup, Show } from "solid-js";
import { bytes, hex, number } from "../model/format.ts";
import { ASSEMBLY_LIBRARY } from "../model/report.ts";
import { usePage } from "../state.ts";
import type { Part, Unit } from "../types.ts";
import { Jump, StatusChip, useCopyLink } from "./ui.tsx";

const CODE_LABEL: Record<Part, string> = {
  game: "Game code",
  sdk: "PsyQ SDK",
  hand: "Hand-written assembly",
};

const Rows = (props: { rows: [string, JSX.Element][] }) => (
  <dl class="my-3 grid grid-cols-[7.5rem_1fr] gap-x-3 gap-y-1.5 text-sm">
    <For each={props.rows}>
      {([label, value]) => (
        <>
          <dt class="text-mute">{label}</dt>
          <dd class="min-w-0 break-words">{value}</dd>
        </>
      )}
    </For>
  </dl>
);

const muteDash = () => <span class="text-mute">-</span>;
const around = (u: Unit | null) =>
  u
    ? (
      <>
        <Jump to={{ fn: u.id, f: null }}>{u.name}</Jump>
        <code class="text-mute">{` ${u.addr}`}</code>
      </>
    )
    : muteDash();

export function Inspector() {
  const page = usePage();
  let panel: HTMLElement | undefined;
  let opener: Element | null = null;
  const { copied, copy } = useCopyLink();
  const close = () => page.go({ fn: null, f: null }, true);

  const unit = createMemo(
    () => (page.route.fn ? page.model.unitById.get(page.route.fn) ?? null : null),
  );
  const title = () => unit()?.id ?? page.route.fn ?? "";

  createEffect(
    on(title, (current) => {
      if (current) {
        opener ??= document.activeElement;
        panel?.focus({ preventScroll: true });
      } else {
        if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
        opener = null;
      }
    }),
  );
  createEffect(() => {
    if (!page.route.fn) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    onCleanup(() => window.removeEventListener("keydown", onKey));
  });

  return (
    <Show when={page.route.fn}>
      <aside
        class="sticky top-0 h-screen w-100 max-w-full flex-none self-start overflow-auto border-l border-line bg-card p-4 focus:outline-none max-xl:fixed max-xl:inset-x-0 max-xl:top-auto max-xl:bottom-0 max-xl:z-20 max-xl:h-[62dvh] max-xl:w-auto max-xl:rounded-t-xl max-xl:border max-xl:pt-2.5 max-xl:pb-[max(1rem,env(safe-area-inset-bottom))] max-xl:shadow-[0_-8px_24px_rgb(0_0_0/0.35)]"
        ref={panel}
        tabIndex={-1}
        aria-label={`File: ${title()}`}
        data-inspector
      >
        <div class="mx-auto mb-2 h-1 w-10 rounded-full bg-line xl:hidden" aria-hidden="true" />
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="text-sm text-mute">File</div>
            <h2 class="text-xl font-semibold break-all">{title()}</h2>
          </div>
          <div class="flex flex-wrap justify-end gap-1.5">
            <button type="button" class="btn" onClick={copy}>
              {copied() ? "Link copied" : "Copy link"}
            </button>
            <button type="button" class="btn" onClick={close}>Close</button>
          </div>
        </div>
        <Show
          when={unit()}
          fallback={
            <p class="my-2">
              This file is not in the data. It may have been renamed since this link was made.
            </p>
          }
        >
          {(u) => <UnitDetails unit={u()} />}
        </Show>
      </aside>
    </Show>
  );
}

function UnitDetails(props: { unit: Unit }) {
  const page = usePage();
  const selected = () =>
    props.unit.functions.length > 1
      ? props.unit.functions.find((fn) => fn.id === page.route.f)
      : undefined;

  const unitRows = (): [string, JSX.Element][] => {
    const u = props.unit;
    const target = page.model.targetById.get(u.target)!;
    const at = target.units.indexOf(u);
    const rows: [string, JSX.Element][] = [
      ["Address", u.addr ? <code>{u.addr}</code> : muteDash()],
      ...(u.address !== null
        ? [["Ends at", <code>{hex(u.address + u.bytes)}</code>] as [string, JSX.Element]]
        : []),
      ["Size", bytes(u.bytes)],
      ["Status", <StatusChip status={u.status} />],
      ["Functions", `${number(u.matched)} of ${number(u.functions.length)} match`],
      ...(u.fuzzyReported
        ? [["Fuzzy match", `${u.fuzzy.toFixed(1)}%`] as [string, JSX.Element]]
        : []),
      ["Code", CODE_LABEL[u.type]],
    ];
    if (u.type === "sdk") {
      rows.push([
        "Library",
        u.library === ASSEMBLY_LIBRARY ? "split assembly" : (u.library ?? "-"),
      ]);
      if (u.member) rows.push(["Member object", <code>{u.member}</code>]);
      if (u.version) rows.push(["PsyQ version", u.version]);
    }
    const noSource = u.type === "sdk"
      ? (u.tier === "assembly"
        ? "None: it is split assembly of the original PsyQ code."
        : "None: it links from the original PsyQ library.")
      : "None yet: this function is still the original assembly.";
    rows.push(
      ["Image", <Jump to={{ view: { type: "image", id: target.id } }}>{target.name}</Jump>],
      [
        "Part of the game",
        <Jump to={{ view: { type: "part", key: target.group } }}>{target.groupLabel}</Jump>,
      ],
      [
        "Source file",
        u.source
          ? <code class={u.source.endsWith(".c") ? undefined : "text-mute"}>{u.source}</code>
          : <span class="text-mute">{noSource}</span>,
      ],
      ["Previous file", around(target.units[at - 1] ?? null)],
      ["Next file", around(target.units[at + 1] ?? null)],
    );
    return rows;
  };

  return (
    <>
      <Show when={selected()}>
        {(fn) => (
          <section class="mt-3 border-t border-line pt-3" aria-label="Function">
            <h3 class="text-sm font-semibold">Function</h3>
            <Rows
              rows={[
                ["Name", <code>{fn().name}</code>],
                ["Address", fn().addr ? <code>{fn().addr}</code> : muteDash()],
                ["Size", bytes(fn().bytes)],
                ["Status", <StatusChip status={fn().status} />],
                ["Fuzzy match", fn().fuzzyReported ? `${fn().fuzzy.toFixed(1)}%` : muteDash()],
              ]}
            />
          </section>
        )}
      </Show>
      <Rows rows={unitRows()} />
    </>
  );
}
