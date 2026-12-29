import { render } from "solid-js/web";
import "../styles/app.css";
import {
  parseCatalog,
  parseTrackManifest,
  type PreviewTrack,
  resolveAsset,
  viewerTrack,
} from "./model.ts";
import { PreviewsApp } from "./PreviewsApp.tsx";

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url}: ${response.status} ${response.statusText}`.trim());
  }
  return response.json();
}

async function loadPreviews(): Promise<PreviewTrack[]> {
  const catalog = parseCatalog(await fetchJson("./catalog.json"));
  const tracks = await Promise.all(
    catalog.tracks.map(async (track) => {
      if (track.kind === "viewer") return viewerTrack(track);
      if (!track.manifest) {
        throw new Error(`Track ${track.id} is missing a manifest path`);
      }
      const raw = await fetchJson(resolveAsset("", track.manifest));
      return parseTrackManifest(track, raw);
    }),
  );
  return tracks;
}

function LoadError(props: { message: string }) {
  return (
    <div class="mx-auto max-w-5xl px-4 pt-5 pb-16">
      <h1 class="text-2xl leading-tight font-bold">Breath of Fire III visual previews</h1>
      <div class="card mt-6">
        <h2 class="text-xl font-semibold">The preview catalog could not be loaded</h2>
        <p class="mt-1 text-sm text-mute">{props.message}</p>
        <p class="mt-2 text-sm">
          <a class="link" href="">Reload the page</a> or return to{" "}
          <a class="link" href="../">Decompilation status</a>.
        </p>
      </div>
    </div>
  );
}

const host = document.getElementById("page");
if (host) {
  loadPreviews()
    .then((tracks) => {
      host.replaceChildren();
      render(() => <PreviewsApp tracks={tracks} />, host);
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      host.replaceChildren();
      render(() => <LoadError message={message} />, host);
    });
}
