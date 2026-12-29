import {
  CatalogSchema,
  CATEGORIES,
  FrozenManifestSchema,
  type PreviewCategory,
  WaveManifestSchema,
} from "./schema.ts";

export { CATEGORIES, type PreviewCategory };

export type Scalar = string | number | boolean;

export interface MetricItem {
  key: string;
  label: string;
  value: string;
}

export interface ZoomSpec {
  kind: "region" | "image";
  x: number;
  y: number;
  scale: number;
  label: string;
  src?: string;
}

export interface ComparePair {
  id: string;
  label: string;
  beforeSrc: string;
  afterSrc: string;
  beforeLabel: string;
  afterLabel: string;
}

export interface RenderBoard {
  title: string;
  src: string;
}

export interface PreviewEntry {
  id: string;
  trackId: string;
  title: string;
  category: PreviewCategory;
  kind: "compare" | "clip" | "viewer";
  scene?: string;
  preset?: string;
  settings: MetricItem[];
  metrics: MetricItem[];
  pairs: ComparePair[];
  zoom?: ZoomSpec;
  clipSrc?: string;
  posterSrc?: string;
  viewerSrc?: string;
  renders: RenderBoard[];
}

export interface PreviewTrack {
  id: string;
  title: string;
  category: PreviewCategory;
  summary?: string;
  baseCommit?: string;
  commit?: string;
  overviewImage?: string;
  entries: PreviewEntry[];
}

export interface CatalogTrack {
  id: string;
  title: string;
  category: PreviewCategory;
  kind: "manifest" | "viewer";
  summary?: string;
  manifest?: string;
  viewer?: string;
  renders: RenderBoard[];
  metrics: MetricItem[];
}

export interface Catalog {
  schema: 1;
  tracks: CatalogTrack[];
}

const CATEGORY_SET = new Set<string>(CATEGORIES);

export function normalizeCategory(value: string): PreviewCategory {
  if (CATEGORY_SET.has(value) && value !== "All") return value as PreviewCategory;
  const lower = value.toLowerCase();
  if (lower.includes("light") || lower.includes("shadow") || lower.includes("bleed")) {
    return "Lighting & Shadows";
  }
  if (lower.includes("bug") || lower.includes("fix")) return "Bugfixes";
  if (lower.includes("asset") || lower.includes("pack") || lower.includes("texture")) {
    return "Asset Packs";
  }
  if (lower.includes("3d") || lower.includes("model") || lower.includes("character")) {
    return "3D Models";
  }
  if (lower.includes("ui") || lower.includes("font") || lower.includes("hud")) return "UI & Fonts";
  if (lower.includes("clip") || lower.includes("video") || lower.includes("anim")) return "Clips";
  return "Bugfixes";
}

function formatKey(key: string): string {
  return key.replaceAll("_", " ");
}

function formatScalar(value: Scalar): string {
  if (typeof value === "number") {
    return Number.isInteger(value) ? value.toLocaleString("en-US") : String(value);
  }
  if (typeof value === "boolean") return value ? "yes" : "no";
  return value;
}

function toMetricItems(record?: Record<string, Scalar>): MetricItem[] {
  if (!record) return [];
  return Object.entries(record).map(([key, value]) => ({
    key,
    label: formatKey(key),
    value: formatScalar(value),
  }));
}

export function resolveAsset(baseDir: string, path: string): string {
  if (/^(https?:|\/|\.\/|\.\.\/)/.test(path)) return path;
  const cleanBase = baseDir.replace(/\/+$/, "");
  const cleanPath = path.replace(/^\/+/, "");
  return cleanBase ? `./${cleanBase}/${cleanPath}` : `./${cleanPath}`;
}

function dirOf(path: string): string {
  const index = path.lastIndexOf("/");
  return index === -1 ? "" : path.slice(0, index);
}

export function shortCommit(sha?: string): string | null {
  if (!sha) return null;
  const trimmed = sha.trim();
  return trimmed.length >= 7 ? trimmed.slice(0, 7) : trimmed || null;
}

export function parseCatalog(raw: unknown): Catalog {
  const parsed = CatalogSchema.parse(raw);
  return {
    schema: parsed.schema,
    tracks: parsed.tracks.map((track) => ({
      id: track.id,
      title: track.title,
      category: normalizeCategory(track.category),
      kind: track.kind,
      summary: track.summary,
      manifest: track.manifest,
      viewer: track.viewer,
      renders: (track.renders ?? []).map((board) => ({
        title: board.title,
        src: resolveAsset("", board.src),
      })),
      metrics: toMetricItems(track.metrics),
    })),
  };
}

export function viewerTrack(track: CatalogTrack): PreviewTrack {
  const viewerSrc = track.viewer ? resolveAsset("", track.viewer) : "";
  return {
    id: track.id,
    title: track.title,
    category: track.category,
    summary: track.summary,
    entries: [
      {
        id: `${track.id}-studio`,
        trackId: track.id,
        title: track.title,
        category: track.category,
        kind: "viewer",
        settings: [{ key: "format", label: "format", value: "GLB + Three.js studio" }],
        metrics: track.metrics,
        pairs: [],
        viewerSrc,
        renders: track.renders,
      },
    ],
  };
}

export function parseTrackManifest(catalogTrack: CatalogTrack, raw: unknown): PreviewTrack {
  const baseDir = catalogTrack.manifest ? dirOf(catalogTrack.manifest) : catalogTrack.id;

  const frozen = FrozenManifestSchema.safeParse(raw);
  if (frozen.success) {
    const data = frozen.data;
    const entries: PreviewEntry[] = data.entries.map((entry) => {
      const category = normalizeCategory(entry.category);
      const isClip = Boolean(entry.clip) && !entry.before && !entry.after;
      const pairs: ComparePair[] = entry.before && entry.after
        ? [
          {
            id: "default",
            label: `${entry.before_label ?? "Before"} vs ${entry.after_label ?? "After"}`,
            beforeSrc: resolveAsset(baseDir, entry.before),
            afterSrc: resolveAsset(baseDir, entry.after),
            beforeLabel: entry.before_label ?? "Before",
            afterLabel: entry.after_label ?? "After",
          },
        ]
        : [];
      let zoom: ZoomSpec | undefined;
      if (typeof entry.zoom === "string") {
        zoom = {
          kind: "image",
          x: 0.5,
          y: 0.5,
          scale: 2,
          label: "2x zoom crop",
          src: resolveAsset(baseDir, entry.zoom),
        };
      } else if (entry.zoom) {
        zoom = {
          kind: "region",
          x: entry.zoom.x,
          y: entry.zoom.y,
          scale: entry.zoom.scale ?? 2,
          label: entry.zoom.label ?? "2x zoom",
        };
      }
      return {
        id: entry.id,
        trackId: data.track,
        title: entry.title,
        category,
        kind: isClip ? "clip" : "compare",
        scene: entry.scene,
        preset: entry.preset,
        settings: toMetricItems(entry.settings),
        metrics: toMetricItems(entry.metrics),
        pairs,
        zoom,
        clipSrc: entry.clip ? resolveAsset(baseDir, entry.clip) : undefined,
        posterSrc: entry.poster ? resolveAsset(baseDir, entry.poster) : undefined,
        renders: [],
      };
    });
    return {
      id: data.track,
      title: data.title || catalogTrack.title,
      category: catalogTrack.category,
      summary: catalogTrack.summary,
      baseCommit: data.base_commit,
      commit: data.commit,
      entries,
    };
  }

  const wave = WaveManifestSchema.parse(raw);
  const pairEntries = Object.entries(wave.pairs);
  const orderedPairs = pairEntries.sort(([a], [b]) => {
    if (a === "showcase") return -1;
    if (b === "showcase") return 1;
    return a.localeCompare(b);
  });

  const entries: PreviewEntry[] = wave.scenes.map((scene) => {
    const variants: Record<string, string> = {
      vanilla: scene.vanilla,
      control: scene.control,
      modern: scene.modern,
    };
    const pairs: ComparePair[] = [];
    for (const [pairId, [beforeKey, afterKey]] of orderedPairs) {
      const beforePath = variants[beforeKey];
      const afterPath = variants[afterKey];
      if (!beforePath || !afterPath) continue;
      const beforeLabel = wave.labels[beforeKey] ?? beforeKey;
      const afterLabel = wave.labels[afterKey] ?? afterKey;
      pairs.push({
        id: pairId,
        label: `${beforeLabel} vs ${afterLabel}`,
        beforeSrc: resolveAsset(baseDir, beforePath),
        afterSrc: resolveAsset(baseDir, afterPath),
        beforeLabel,
        afterLabel,
      });
    }
    const settings: MetricItem[] = [
      { key: "wave", label: "wave", value: String(wave.wave) },
    ];
    if (scene.vblank !== undefined) {
      settings.push({
        key: "vblank",
        label: "vblank",
        value: scene.vblank.toLocaleString("en-US"),
      });
    }
    const metrics: MetricItem[] = [
      { key: "variants", label: "variants", value: "Vanilla / Modern / Packs" },
    ];
    if (wave.release_sha256) {
      metrics.push({ key: "pack_sha", label: "pack sha", value: wave.release_sha256.slice(0, 8) });
    }
    return {
      id: `${catalogTrack.id}-${scene.scene.replaceAll("/", "-")}`,
      trackId: catalogTrack.id,
      title: scene.label,
      category: catalogTrack.category,
      kind: "compare",
      scene: scene.scene,
      preset: `wave-${wave.wave}`,
      settings,
      metrics,
      pairs,
      renders: [],
    };
  });

  return {
    id: catalogTrack.id,
    title: catalogTrack.title,
    category: catalogTrack.category,
    summary: catalogTrack.summary,
    overviewImage: wave.comparison ? resolveAsset(baseDir, wave.comparison) : undefined,
    entries,
  };
}

export function filterTracks(tracks: PreviewTrack[], category: PreviewCategory): PreviewTrack[] {
  if (category === "All") return tracks;
  const out: PreviewTrack[] = [];
  for (const track of tracks) {
    const entries = track.entries.filter((entry) => entry.category === category);
    if (entries.length > 0) out.push({ ...track, entries });
  }
  return out;
}

export function categoryCounts(tracks: PreviewTrack[]): Record<PreviewCategory, number> {
  const counts = Object.fromEntries(CATEGORIES.map((cat) => [cat, 0])) as Record<
    PreviewCategory,
    number
  >;
  for (const track of tracks) {
    for (const entry of track.entries) {
      counts.All += 1;
      counts[entry.category] += 1;
    }
  }
  return counts;
}
