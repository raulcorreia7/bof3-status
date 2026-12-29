import tailwindcss from "@tailwindcss/vite";
import { cpSync, createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import solid from "vite-plugin-solid";

const root = fileURLToPath(new URL(".", import.meta.url));
const previewsSource = join(root, "public", "previews");

const MIME_TYPES: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webm": "video/webm",
  ".webp": "image/webp",
};

function servePublicPreviews(): Plugin {
  const middleware = (
    req: { url?: string },
    res: { setHeader: (k: string, v: string) => void; statusCode: number },
    next: () => void,
  ) => {
    const rawUrl = req.url?.split("?")[0] ?? "";
    if (
      !rawUrl.startsWith("/previews/") || rawUrl === "/previews/"
      || rawUrl === "/previews/index.html"
    ) {
      next();
      return;
    }
    const rel = normalize(decodeURIComponent(rawUrl.slice("/previews/".length)));
    if (rel.startsWith("..") || rel.includes("\0")) {
      next();
      return;
    }
    const file = join(previewsSource, rel);
    if (!file.startsWith(previewsSource) || !existsSync(file) || !statSync(file).isFile()) {
      next();
      return;
    }
    res.statusCode = 200;
    res.setHeader("Content-Type", MIME_TYPES[extname(file)] ?? "application/octet-stream");
    createReadStream(file).pipe(res as unknown as NodeJS.WritableStream);
  };

  return {
    name: "bof3-public-previews",
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
    closeBundle() {
      if (existsSync(previewsSource)) {
        cpSync(previewsSource, join(root, "site", "previews"), { recursive: true });
      }
    },
  };
}

export default defineConfig({
  base: "./",
  publicDir: "data",
  plugins: [solid(), tailwindcss(), servePublicPreviews()],
  build: {
    outDir: "site",
    emptyOutDir: true,
    target: "es2022",
    rollupOptions: {
      input: {
        main: resolve(root, "index.html"),
        previews: resolve(root, "previews/index.html"),
      },
    },
  },
});
