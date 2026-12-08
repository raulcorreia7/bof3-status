import { render } from "solid-js/web";
import { modelFromReport } from "./model/report.ts";
import "./styles/app.css";
import type { Model } from "./types.ts";
import { App } from "./views/App.tsx";

async function loadReport(): Promise<Model> {
  const response = await fetch("report.json");
  if (!response.ok) {
    throw new Error(`report.json: ${response.status} ${response.statusText}`.trim());
  }
  return modelFromReport(await response.json());
}

function LoadError(props: { message: string }) {
  return (
    <div class="mx-auto max-w-5xl px-4 pt-5 pb-16">
      <h1 class="text-2xl leading-tight font-bold">Breath of Fire III decompilation</h1>
      <div class="card mt-6">
        <h2 class="text-xl font-semibold">The status data could not be loaded</h2>
        <p class="mt-1 text-sm text-mute">The report could not be read ({props.message}).</p>
        <p class="mt-2 text-sm">
          <a class="link" href="">Reload the page</a> or open{" "}
          <a class="link" href="report.json">report.json</a> directly.
        </p>
        <p class="mt-2 text-sm text-mute">
          The same picture is available as <a class="link" href="progress.png">progress.png</a>
        </p>
      </div>
    </div>
  );
}

const host = document.getElementById("page");
if (host) {
  loadReport()
    .then((model) => {
      host.replaceChildren();
      render(() => <App model={model} />, host);
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      host.replaceChildren();
      render(() => <LoadError message={message} />, host);
    });
}
