import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  categoryCounts,
  filterTracks,
  parseCatalog,
  parseTrackManifest,
  type PreviewTrack,
  viewerTrack,
} from "../src/previews/model.ts";

const PREVIEWS_DIR = fileURLToPath(new URL("../public/previews", import.meta.url));

function readJson(relPath: string): unknown {
  return JSON.parse(readFileSync(join(PREVIEWS_DIR, relPath), "utf8"));
}

function assetExists(resolvedPath: string): boolean {
  const clean = resolvedPath.replace(/^\.\//, "");
  return existsSync(join(PREVIEWS_DIR, clean));
}

test("seeded catalog and all track manifests parse with valid assets", () => {
  const catalog = parseCatalog(readJson("catalog.json"));
  assert.equal(catalog.schema, 1);
  assert.ok(catalog.tracks.length >= 3);

  const tracks: PreviewTrack[] = catalog.tracks.map((track) => {
    if (track.kind === "viewer") {
      assert.ok(track.viewer && assetExists(track.viewer), `missing viewer ${track.viewer}`);
      for (const board of track.renders) {
        assert.ok(assetExists(board.src), `missing render ${board.src}`);
      }
      return viewerTrack(track);
    }
    assert.ok(track.manifest, `missing manifest path for ${track.id}`);
    const parsed = parseTrackManifest(track, readJson(track.manifest));
    if (parsed.overviewImage) {
      assert.ok(assetExists(parsed.overviewImage), `missing overview ${parsed.overviewImage}`);
    }
    for (const entry of parsed.entries) {
      for (const pair of entry.pairs) {
        assert.ok(assetExists(pair.beforeSrc), `missing before ${pair.beforeSrc}`);
        assert.ok(assetExists(pair.afterSrc), `missing after ${pair.afterSrc}`);
      }
      if (entry.clipSrc) {
        assert.ok(assetExists(entry.clipSrc), `missing clip ${entry.clipSrc}`);
      }
      if (entry.posterSrc) {
        assert.ok(assetExists(entry.posterSrc), `missing poster ${entry.posterSrc}`);
      }
      if (entry.zoom?.src) {
        assert.ok(assetExists(entry.zoom.src), `missing zoom ${entry.zoom.src}`);
      }
    }
    return parsed;
  });

  const counts = categoryCounts(tracks);
  assert.ok(counts["3D Models"] >= 1);
  assert.ok(counts["Asset Packs"] >= 12);
  assert.ok(counts.Bugfixes >= 8);
  assert.ok(counts.Clips >= 1);
  assert.equal(
    counts.All,
    counts["Lighting & Shadows"]
      + counts.Bugfixes
      + counts["Asset Packs"]
      + counts["3D Models"]
      + counts["UI & Fonts"]
      + counts.Clips,
  );

  const filtered = filterTracks(tracks, "Bugfixes");
  assert.ok(filtered.length >= 3);
  const bugfixIds = new Set(filtered.map((track) => track.id));
  assert.ok(bugfixIds.has("gaist-fix"));
  assert.ok(bugfixIds.has("elevator-fix"));
  assert.ok(bugfixIds.has("gaist-widescreen"));
  assert.ok(
    filtered.every((track) => track.entries.every((entry) => entry.category === "Bugfixes")),
  );
});

test("frozen schema 1 manifest supports string zoom and clips", () => {
  const track = parseTrackManifest(
    {
      id: "lighting-shadows",
      title: "Lighting & Shadows",
      category: "Lighting & Shadows",
      kind: "manifest",
      manifest: "lighting-shadows/manifest.json",
      renders: [],
      metrics: [],
    },
    {
      schema: 1,
      track: "lighting-shadows",
      title: "Dynamic Shadows",
      base_commit: "1111111abcdef",
      commit: "2222222abcdef",
      entries: [
        {
          id: "mcneil-noon",
          title: "McNeil Manor shadows",
          category: "Lighting & Shadows",
          scene: "area/7",
          preset: "hd2d",
          settings: { shadow_map: 2048 },
          before: "mcneil-before.webp",
          after: "mcneil-after.webp",
          zoom: "mcneil-zoom.webp",
          metrics: { frame_ms: 1.4 },
        },
      ],
    },
  );

  assert.equal(track.id, "lighting-shadows");
  assert.equal(track.entries.length, 1);
  const entry = track.entries[0]!;
  assert.equal(entry.kind, "compare");
  assert.equal(entry.zoom?.kind, "image");
  assert.equal(entry.zoom?.src, "./lighting-shadows/mcneil-zoom.webp");
  assert.equal(entry.pairs[0]?.beforeSrc, "./lighting-shadows/mcneil-before.webp");
  assert.equal(entry.pairs[0]?.afterSrc, "./lighting-shadows/mcneil-after.webp");
});
