// Serves the app's web build: the public demo on a phone (docs/demo/plan.md),
// at demo.salescenta.com/app. The demo dashboard passes /app through to this
// service over Railway's private network; it has no address of its own.
//
//   npx expo export --platform web --output-dir dist   (EXPO_PUBLIC_DEMO=true)
//   node web-demo/server.mjs dist
//
// On Railway those are the service's custom build and start commands, with
// /app as its health check (config files are deprecated there).
//
// No dependencies. Everything is under BASE_PATH (/app, as the export's
// experiments.baseUrl in app.config.js); other paths go to it. Every path
// without a file gets index.html (the app routes in the browser); hashed
// build files are cached for a year and index.html never; text is gzipped
// once and kept in memory; nothing is indexed. PORT comes from Railway.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync, statSync } from "node:fs";
import { extname, join, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";

const root = resolve(process.argv[2] ?? "dist");
const port = Number(process.env.PORT ?? 8080);
const base = (process.env.BASE_PATH ?? "/app").replace(/\/$/, "");
const index = join(root, "index.html");

if (!existsSync(index)) {
  console.error(`No index.html in ${root}: run the web export first.`);
  process.exit(1);
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};
const COMPRESSIBLE = new Set([".html", ".js", ".css", ".json", ".map", ".svg", ".txt", ".ttf", ".otf"]);

// Build files carry a content hash in their name, so a new build never
// reuses an old name.
const isHashed = (path) =>
  path.startsWith("/_expo/static/") || path.startsWith("/assets/");

const files = new Map(); // path -> { body, gzipped }

async function load(file) {
  let entry = files.get(file);
  if (!entry) {
    const body = await readFile(file);
    const gzipped = COMPRESSIBLE.has(extname(file)) ? gzipSync(body) : null;
    entry = { body, gzipped };
    files.set(file, entry);
  }
  return entry;
}

function locate(urlPath) {
  let path;
  try {
    path = decodeURIComponent(urlPath.split("?")[0]);
  } catch {
    return null;
  }
  const file = resolve(join(root, path));
  if (file !== root && !file.startsWith(root + sep)) return null;
  if (existsSync(file) && statSync(file).isFile()) return { file, path };
  return null;
}

createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  // Only the app's own path is served; anything else is sent to it.
  const [pathname, query] = (req.url ?? "/").split(/\?(.*)/s);
  if (base && pathname !== base && !pathname.startsWith(`${base}/`)) {
    res.writeHead(302, { Location: base }).end();
    return;
  }
  const inner = pathname.slice(base.length) || "/";

  const found = locate(query ? `${inner}?${query}` : inner);
  // A missing build file is a real 404; any other path is an app route.
  if (!found && isHashed(inner)) {
    res.writeHead(404).end();
    return;
  }
  const file = found?.file ?? index;
  const path = found?.path ?? "/index.html";

  try {
    const { body, gzipped } = await load(file);
    const gzip = gzipped && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "");
    const out = gzip ? gzipped : body;
    res.writeHead(200, {
      "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
      "Content-Length": out.length,
      "Cache-Control": isHashed(path)
        ? "public, max-age=31536000, immutable"
        : "no-cache",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
      Vary: "Accept-Encoding",
      ...(gzip ? { "Content-Encoding": "gzip" } : {}),
    });
    res.end(req.method === "HEAD" ? undefined : out);
  } catch (err) {
    console.error(err);
    res.writeHead(500).end();
  }
}).listen(port, () => console.log(`Web demo on :${port}, serving ${root}`));
