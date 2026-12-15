import { For, Show } from "solid-js";
import { bytes, number, percent, plural } from "../model/format.ts";
import { usePage } from "../state.ts";
import type { Group, Target } from "../types.ts";
import { CodeParts, gameMapRoute, Jump, Meter } from "./ui.tsx";

const imageAria = (t: Target) =>
  `${t.name}: ${number(t.code.exact)} of ${plural(t.code.functions, "function")} rebuilt in C, ${
    number(t.code.draft)
  } draft, ${bytes(t.code.bytes)}`;

export function Domains() {
  const page = usePage();
  const groups = () => page.model.groups.filter((g) => g.code.functions);
  return <For each={groups()}>{(group) => <GroupBlock group={group} />}</For>;
}

function GroupBlock(props: { group: Group }) {
  const images = () => props.group.targets.filter((t) => t.code.functions);
  const peak = () => Math.max(...images().map((t) => t.code.bytes), 1);
  const line = () =>
    `${number(props.group.code.exact)} of ${plural(props.group.code.functions, "function")} · ${
      bytes(props.group.code.bytes)
    } · ${plural(images().length, "image")}`;

  return (
    <div class="mt-8" data-group={props.group.key}>
      <div class="flex flex-wrap items-baseline gap-x-3">
        <h3 class="text-lg font-semibold">
          <Jump to={gameMapRoute({ type: "part", key: props.group.key })}>
            {props.group.label}
          </Jump>
        </h3>
        <span class="text-2xl font-bold tabular-nums">
          {`${percent(props.group.code.exact, props.group.code.functions, 3)}%`}
        </span>
        <span class="text-sm text-mute tabular-nums">{line()}</span>
      </div>
      <p class="text-sm text-mute">{props.group.note}</p>
      <Meter code={props.group.code} aria={`${props.group.label}: ${line()}`} class="my-2 h-3.5" />
      <Show
        when={props.group.tiles}
        fallback={
          <ul class="mt-3 grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 text-sm sm:grid-cols-[minmax(7rem,13rem)_1fr_auto] sm:gap-y-1.5">
            <For each={images()}>
              {(image) => (
                <li class="col-span-full grid grid-cols-subgrid items-center gap-y-1">
                  <Jump
                    to={gameMapRoute({ type: "image", id: image.id })}
                    class="break-words"
                    title={image.id}
                  >
                    {image.name}
                  </Jump>
                  <div
                    class="bar col-span-2 row-start-2 h-3 sm:col-span-1 sm:col-start-2 sm:row-start-1"
                    style={{ width: `${Math.max((100 * image.code.bytes) / peak(), 2)}%` }}
                    role="img"
                    aria-label={imageAria(image)}
                  >
                    <CodeParts code={image.code} />
                  </div>
                  <span class="text-right whitespace-nowrap text-mute tabular-nums">
                    {`${number(image.code.exact)} of ${number(image.code.functions)} · ${
                      bytes(image.code.bytes)
                    }`}
                  </span>
                </li>
              )}
            </For>
          </ul>
        }
      >
        <ul class="mt-3 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-1.5">
          <For each={images()}>
            {(image) => (
              <li>
                <Jump
                  to={gameMapRoute({ type: "image", id: image.id })}
                  class="block h-full rounded-md border border-line bg-card px-2 py-1.5 text-ink hover:border-accent hover:no-underline"
                  title={image.id}
                  aria-label={imageAria(image)}
                >
                  <span class="block text-xs/tight font-medium break-words">{image.name}</span>
                  <span class="bar my-1 h-1.5" aria-hidden="true">
                    <CodeParts code={image.code} />
                  </span>
                  <span class="flex justify-between gap-1 text-xs text-mute tabular-nums">
                    <span>{`${number(image.code.exact)} of ${number(image.code.functions)}`}</span>
                    <span>{bytes(image.code.bytes)}</span>
                  </span>
                </Jump>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </div>
  );
}
