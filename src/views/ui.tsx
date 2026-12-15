import { createSignal, For, type JSX, onCleanup } from "solid-js";
import { percent } from "../model/format.ts";
import type { Route } from "../model/route.ts";
import { codeCounts, codeSizes, STATUS } from "../model/status.ts";
import { usePage } from "../state.ts";
import type { Code, Fn, Status } from "../types.ts";

export const gameMapRoute = (
  view: Extract<Route["view"], { type: "image" | "part" }>,
): Partial<Route> => ({
  view,
  fn: null,
  f: null,
  q: "",
  sort: "address",
  dir: "asc",
});

export const sdkVersion = (functions: Fn[]): string =>
  functions.find((fn) => fn.type === "sdk" && fn.version)?.version ?? "";

export function useCopyLink(): { copied: () => boolean; copy: () => Promise<void> } {
  const [copied, setCopied] = createSignal(false);
  let timer = 0;
  onCleanup(() => window.clearTimeout(timer));
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the address bar still holds the link */
    }
  };
  return { copied, copy };
}

export const Chip = (props: { color: string; class?: string }) => (
  <i
    class={`inline-block size-2.5 flex-none rounded-xs ${props.class ?? "mr-1.5"}`}
    style={{ background: props.color }}
    aria-hidden="true"
  />
);

export const StatusChip = (props: { status: Status }) => (
  <span class="inline-flex items-center whitespace-nowrap">
    <Chip color={STATUS[props.status].color} />
    {STATUS[props.status].label}
  </span>
);

export const StatusKey = (props: { items: { label: string; color: string; sub: string }[] }) => (
  <ul class="mt-3 flex flex-wrap gap-x-6 gap-y-2">
    <For each={props.items}>
      {(item) => (
        <li class="flex items-start">
          <Chip color={item.color} class="mt-1.5 mr-2" />
          <span>
            {item.label}
            <span class="block text-sm text-mute tabular-nums">{item.sub}</span>
          </span>
        </li>
      )}
    </For>
  </ul>
);

export const CodeParts = (props: { code: Code; by?: "functions" | "bytes" }) => {
  const parts = () => {
    const byBytes = props.by === "bytes";
    const total = byBytes ? props.code.bytes : props.code.functions;
    return (byBytes ? codeSizes(props.code) : codeCounts(props.code)).map(([key, amount]) => ({
      width: percent(amount, total, 3),
      color: STATUS[key].color,
    }));
  };
  return (
    <For each={parts()}>
      {(part) => <i style={{ width: `${part.width}%`, background: part.color }} />}
    </For>
  );
};

export const Meter = (
  props: { code: Code; aria: string; by?: "functions" | "bytes"; class?: string },
) => (
  <div class={`bar ${props.class ?? "my-2"}`} role="img" aria-label={props.aria}>
    <CodeParts code={props.code} by={props.by} />
  </div>
);

export function Jump(
  props: {
    to: Partial<Route>;
    scroll?: string;
    class?: string;
    title?: string;
    "aria-label"?: string;
    "aria-current"?: boolean;
    children: JSX.Element;
  },
) {
  const page = usePage();
  const open = (event: MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    page.go(props.to, false, props.scroll);
  };
  return (
    <a
      class={props.class}
      href={page.href(props.to, props.scroll)}
      title={props.title}
      aria-label={props["aria-label"]}
      aria-current={props["aria-current"] ? "true" : undefined}
      onClick={open}
    >
      {props.children}
    </a>
  );
}
