import { TreemapChart } from "echarts/charts";
import { TooltipComponent } from "echarts/components";
import type { ECharts, EChartsCoreOption } from "echarts/core";
import * as echarts from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { createEffect, onCleanup, onMount, untrack } from "solid-js";

echarts.use([TreemapChart, TooltipComponent, CanvasRenderer]);

export interface ChartClick {
  data?: { ref?: unknown };
}

function capture(host: HTMLDivElement): HTMLCanvasElement | null {
  const source = [...host.querySelectorAll("canvas")].find((c) =>
    !c.classList.contains("chart-snapshot")
  );
  if (!source) return null;
  host.querySelector(".chart-snapshot")?.remove();
  const overlay = document.createElement("canvas");
  overlay.className =
    "chart-snapshot pointer-events-none absolute inset-0 size-full transition-opacity duration-180 ease-out";
  overlay.width = source.width;
  overlay.height = source.height;
  const ctx = overlay.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0);
  host.append(overlay);
  return overlay;
}

// Builders must set `animation: false` on the series (treemap ignores the top-level flag and runs a 900 ms update).
// Label formatters must not read the layout back, or the first paint drops labels.
export default function Chart(props: {
  option: EChartsCoreOption;
  height: number;
  label: string;
  onClick?: (params: ChartClick) => void;
  crossfade?: boolean;
  replace?: boolean;
}) {
  let host!: HTMLDivElement;
  let chart: ECharts | null = null;

  onMount(() => {
    const create = () => {
      if (chart) return;
      chart = echarts.init(host, null, { renderer: "canvas" });
      chart.on("click", (params) => props.onClick?.(params as ChartClick));
      chart.setOption(props.option);
    };
    const watcher = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && create(),
      { rootMargin: "300px" },
    );
    watcher.observe(host);
    let frame = 0;
    const resizer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => chart?.resize());
    });
    resizer.observe(host);
    onCleanup(() => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      resizer.disconnect();
      host.querySelector(".chart-snapshot")?.remove();
      chart?.dispose();
      chart = null;
    });
  });

  createEffect(() => {
    const option = props.option;
    if (!chart) return;
    // Merge, don't replace: a notMerge update clears the canvas, which flickers on updates.
    const overlay = untrack(() => props.crossfade) ? capture(host) : null;
    chart.setOption(option, untrack(() => props.replace) ? { notMerge: true } : undefined);
    if (overlay) {
      requestAnimationFrame(() => (overlay.style.opacity = "0"));
      window.setTimeout(() => overlay.remove(), 260);
    }
  });

  return (
    <div
      ref={host}
      class="relative w-full"
      style={{ height: `${props.height}px` }}
      role="img"
      aria-label={props.label}
    />
  );
}
