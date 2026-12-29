import { createMemo, For, onCleanup, Show } from "solid-js";
import { browse, PAGE_STEP } from "../model/browse.ts";
import { bytes, number, plural } from "../model/format.ts";
import type { SortKey } from "../model/route.ts";
import { STATUS } from "../model/status.ts";
import { usePage } from "../state.ts";
import { gameMapRoute, Jump, StatusChip, useCopyLink } from "./ui.tsx";

const COLUMNS: readonly { label: string; align?: "r"; sort?: SortKey }[] = [
  { label: "Function", sort: "name" },
  { label: "Status", sort: "status" },
  { label: "Size", align: "r", sort: "size" },
  { label: "Image" },
  { label: "Address", sort: "address" },
];

const FilterSelect = (props: {
  label: string;
  all: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) => (
  <label class="flex flex-col gap-1 text-sm sm:flex-row sm:items-center sm:gap-1.5">
    <span class="text-mute">{props.label}</span>
    <select
      class="w-full rounded-md border border-line bg-card px-2 py-1.5 text-sm text-ink sm:w-auto"
      value={props.value}
      onChange={(e) => props.onChange(e.currentTarget.value)}
    >
      <option value="">{props.all}</option>
      <For each={props.options}>{(o) => <option value={o.value}>{o.label}</option>}</For>
    </select>
  </label>
);

export function FunctionSearch() {
  const page = usePage();
  const { copied, copy } = useCopyLink();
  let pause = 0;
  onCleanup(() => window.clearTimeout(pause));

  const statusOpts = (["pure", "nonmatching", "open"] as const).map((k) => ({
    value: k,
    label: STATUS[k].label,
  }));
  const partOpts = createMemo(() =>
    page.model.groups.filter((g) => g.code.functions).map((g) => ({ value: g.key, label: g.label }))
  );
  const imageOpts = createMemo(() =>
    page.model.targets
      .filter((t) => t.code.functions)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((t) => ({ value: t.id, label: t.name }))
  );

  const active = () => !!(page.route.q || page.route.st || page.route.part || page.route.image);
  const found = createMemo(() => (active() ? browse(page.model, page.route) : []));
  const rows = () => found().slice(0, page.limit);

  const message = () => {
    if (!active()) return "";
    const n = found().length;
    if (!n) return "No function matches. Try fewer words or other filters.";
    return n > page.limit
      ? `Showing ${number(page.limit)} of ${plural(n, "function")}.`
      : `${plural(n, "function")}.`;
  };

  const sortBy = (sort: SortKey) =>
    page.go(
      page.route.sort === sort
        ? { dir: page.route.dir === "asc" ? "desc" : "asc" }
        : { sort, dir: sort === "size" ? "desc" : "asc" },
      true,
    );

  return (
    <>
      <div class="mt-1">
        <p class="mb-2 text-sm text-mute">Searches game functions by name, address or status.</p>
        <div class="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <input
            type="search"
            class="w-full rounded-md border border-line bg-card px-2.5 py-1.5 text-ink sm:max-w-90"
            placeholder="Name, address or status"
            aria-label="Search game functions"
            autocomplete="off"
            value={page.route.q}
            onInput={(e) => {
              const q = e.currentTarget.value;
              window.clearTimeout(pause);
              pause = window.setTimeout(() => page.go({ q }, true), 150);
            }}
          />
          <FilterSelect
            label="Status"
            all="All statuses"
            value={page.route.st}
            options={statusOpts}
            onChange={(st) => page.go({ st }, true)}
          />
          <FilterSelect
            label="Part of the game"
            all="All parts"
            value={page.route.part}
            options={partOpts()}
            onChange={(part) => page.go({ part }, true)}
          />
          <FilterSelect
            label="Image"
            all="All images"
            value={page.route.image}
            options={imageOpts()}
            onChange={(image) => page.go({ image }, true)}
          />
        </div>
      </div>

      <div class="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1">
        <p class="text-sm text-mute" id="count" aria-live="polite">{message()}</p>
        <Show when={rows().length}>
          <button type="button" class="link text-sm" onClick={copy}>
            {copied() ? "Link copied" : "Copy link"}
          </button>
        </Show>
      </div>

      <Show when={rows().length}>
        <div class="mt-2 max-h-[70vh] overflow-x-auto overflow-y-auto rounded-md border border-line bg-card">
          <table class="function-table w-full border-collapse text-sm tabular-nums">
            <thead>
              <tr>
                <For each={COLUMNS}>
                  {(col) => (
                    <th
                      class={`sticky top-0 border-b border-line bg-card px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-mute ${
                        col.align ? "text-right" : "text-left"
                      }`}
                      aria-sort={col.sort
                        ? (page.route.sort === col.sort
                          ? (page.route.dir === "asc" ? "ascending" : "descending")
                          : "none")
                        : undefined}
                    >
                      {col.sort
                        ? (
                          <button
                            type="button"
                            class="cursor-pointer"
                            onClick={() => sortBy(col.sort!)}
                          >
                            {col.label}
                            {page.route.sort === col.sort
                              ? (page.route.dir === "asc" ? " ▲" : " ▼")
                              : ""}
                          </button>
                        )
                        : col.label}
                    </th>
                  )}
                </For>
              </tr>
            </thead>
            <tbody class="divide-y divide-line">
              <For each={rows()}>
                {(fn) => (
                  <tr class={fn.unit === page.route.fn ? "bg-track" : ""} data-fn={fn.unit}>
                    <td data-label="Function" class="px-3 py-1.5 text-left whitespace-nowrap">
                      <Jump to={{ fn: fn.unit, f: fn.id }}>{fn.name}</Jump>
                    </td>
                    <td data-label="Status" class="px-3 py-1.5 text-left whitespace-nowrap">
                      <StatusChip status={fn.status} />
                    </td>
                    <td data-label="Size" class="px-3 py-1.5 text-right whitespace-nowrap">
                      {bytes(fn.bytes)}
                    </td>
                    <td data-label="Image" class="px-3 py-1.5 text-left whitespace-nowrap">
                      <Jump to={gameMapRoute({ type: "image", id: fn.target })}>
                        {page.model.targetById.get(fn.target)?.name ?? ""}
                      </Jump>
                    </td>
                    <td data-label="Address" class="px-3 py-1.5 text-left whitespace-nowrap">
                      <code>{fn.addr || "-"}</code>
                    </td>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
      </Show>

      <Show when={found().length > page.limit}>
        <button type="button" class="btn mt-2.5 text-accent" onClick={page.showMore}>
          {`Show ${number(PAGE_STEP)} more`}
        </button>
      </Show>
    </>
  );
}
