import * as z from "zod/mini";

export const CATEGORIES = [
  "All",
  "Lighting & Shadows",
  "Bugfixes",
  "Asset Packs",
  "3D Models",
  "UI & Fonts",
  "Clips",
] as const;

export type PreviewCategory = (typeof CATEGORIES)[number];

const ScalarValue = z.union([z.string(), z.number(), z.boolean()]);
const ScalarRecord = z.record(z.string(), ScalarValue);

const ZoomObjectSchema = z.object({
  x: z.number(),
  y: z.number(),
  scale: z.optional(z.number()),
  label: z.optional(z.string()),
});

export const ZoomSchema = z.union([z.string(), ZoomObjectSchema]);

export const ManifestEntrySchema = z.object({
  id: z.string(),
  title: z.string(),
  category: z.string(),
  scene: z.optional(z.string()),
  preset: z.optional(z.string()),
  settings: z.optional(ScalarRecord),
  before: z.optional(z.string()),
  after: z.optional(z.string()),
  before_label: z.optional(z.string()),
  after_label: z.optional(z.string()),
  zoom: z.optional(ZoomSchema),
  clip: z.optional(z.string()),
  poster: z.optional(z.string()),
  metrics: z.optional(ScalarRecord),
});

export const FrozenManifestSchema = z.object({
  schema: z.literal(1),
  track: z.string(),
  title: z.string(),
  base_commit: z.optional(z.string()),
  commit: z.optional(z.string()),
  entries: z.array(ManifestEntrySchema),
});

export const WaveManifestSchema = z.object({
  schema: z.literal(1),
  wave: z.number(),
  comparison: z.optional(z.string()),
  labels: z.record(z.string(), z.string()),
  pairs: z.record(z.string(), z.tuple([z.string(), z.string()])),
  qa_sha256: z.optional(z.string()),
  release_sha256: z.optional(z.string()),
  scenes: z.array(
    z.object({
      scene: z.string(),
      label: z.string(),
      vblank: z.optional(z.number()),
      vanilla: z.string(),
      control: z.string(),
      modern: z.string(),
    }),
  ),
});

const RenderBoardSchema = z.object({
  title: z.string(),
  src: z.string(),
});

export const CatalogTrackSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: z.string(),
  kind: z.enum(["manifest", "viewer"]),
  summary: z.optional(z.string()),
  manifest: z.optional(z.string()),
  viewer: z.optional(z.string()),
  renders: z.optional(z.array(RenderBoardSchema)),
  metrics: z.optional(ScalarRecord),
});

export const CatalogSchema = z.object({
  schema: z.literal(1),
  tracks: z.array(CatalogTrackSchema),
});
