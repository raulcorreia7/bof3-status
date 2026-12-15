//   #fn/<unit>  #image/<id>  #part/<key>  #?q=...  #map|#find|... (legacy #target/ and #group/ redirect)

export type View = { type: "home" } | { type: "image"; id: string } | { type: "part"; key: string };
export type SortKey = "address" | "size" | "name" | "status";

export interface Route {
  view: View;
  fn: string | null;
  f: string | null;
  q: string;
  by: "part" | "image";
  st: string;
  part: string;
  image: string;
  sort: SortKey;
  dir: "asc" | "desc";
}

export const HOME: Route = {
  view: { type: "home" },
  fn: null,
  f: null,
  q: "",
  by: "part",
  st: "",
  part: "",
  image: "",
  sort: "address",
  dir: "asc",
};

const SORTS: readonly SortKey[] = ["address", "size", "name", "status"];

export const SECTIONS = [
  { id: "map", title: "Parts of the game" },
  { id: "overview", title: "How far along?" },
  { id: "find", title: "Find a function" },
  { id: "method", title: "How progress is measured" },
  { id: "parts", title: "Explore the parts" },
  { id: "sdk", title: "PsyQ SDK" },
] as const;
export type SectionId = (typeof SECTIONS)[number]["id"];

export const sectionOfHash = (hash: string): SectionId | null => {
  const [path = ""] = hash.replace(/^#/, "").split("?");
  return SECTIONS.find((s) => s.id === path)?.id ?? null;
};

export function sectionHash(route: Route, section: string): string {
  const rest = formatHash({ ...route, view: HOME.view, fn: null });
  return `#${section}${rest.includes("?") ? rest.slice(rest.indexOf("?")) : ""}`;
}

export const isLegacyPath = (hash: string): boolean => /^#(target|group)\//.test(hash);

export function parseHash(hash: string): Route {
  const [path = "", query = ""] = hash.replace(/^#/, "").split("?");
  const params = new URLSearchParams(query);
  const [type, ...rest] = path.split("/").filter(Boolean).map(decodeURIComponent);
  const id = rest.join("/");
  const view: View = id && (type === "image" || type === "target")
    ? { type: "image", id }
    : id && (type === "part" || type === "group")
    ? { type: "part", key: id }
    : { type: "home" };
  return {
    view,
    fn: type === "fn" && id ? id : params.get("fn"),
    f: params.get("f"),
    q: params.get("q") ?? "",
    by: params.get("by") === "image" ? "image" : "part",
    st: params.get("st") ?? "",
    part: params.get("part") ?? "",
    image: params.get("image") ?? "",
    sort: SORTS.find((s) => s === params.get("sort")) ?? HOME.sort,
    dir: params.get("dir") === "desc" ? "desc" : "asc",
  };
}

export const pagePath = (view: View): string =>
  view.type === "image"
    ? `image/${encodeURIComponent(view.id)}`
    : view.type === "part"
    ? `part/${encodeURIComponent(view.key)}`
    : "";

export function formatHash(route: Route): string {
  const params = new URLSearchParams();
  const page = pagePath(route.view);
  const path = page || (route.fn ? `fn/${encodeURIComponent(route.fn)}` : "");
  const fields: [string, string | null | false][] = [
    ["fn", page ? route.fn : false],
    ["f", route.fn ? route.f : false],
    ["q", route.q],
    ["by", route.by !== HOME.by && route.by],
    ["st", route.st],
    ["part", route.part],
    ["image", route.image],
    ["sort", route.sort !== HOME.sort && route.sort],
    ["dir", route.dir !== HOME.dir && route.dir],
  ];
  for (const [k, v] of fields) if (v) params.set(k, v);
  const query = params.toString();
  return path || query ? `#${path}${query ? `?${query}` : ""}` : "";
}

// A copy: the store mutates objects in place, so shared constants like HOME.view must never reach it.
export function step(current: Route, patch: Partial<Route>, section?: string) {
  const route = structuredClone({ ...current, ...patch });
  const onHome = route.view.type === "home";
  if (section && onHome) route.fn = null;
  return {
    route,
    hash: section && onHome ? sectionHash(route, section) : formatHash(route),
    newPage: pagePath(route.view) !== pagePath(current.view),
  };
}

export function hrefOf(route: Route, patch: Partial<Route>, section?: string): string {
  const next = { ...route, ...patch };
  return (section && next.view.type === "home" ? sectionHash(next, section) : formatHash(next))
    || "#";
}
