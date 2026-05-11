// Simple static file server for hosting the legacy site on Node hosts (Render, etc.)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../public/legacy");
const PORT = process.env.PORT || 10000;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

function safeJoin(base, target) {
  const resolved = path.resolve(base, "." + target);
  if (!resolved.startsWith(base)) return null;
  return resolved;
}

const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    let pathname = decodeURIComponent(url.pathname);

    // Redirect root to /legacy/index.html so React basename matches
    if (pathname === "/") {
      res.writeHead(302, { Location: "/legacy/index.html" });
      res.end();
      return;
    }

    // Strip optional /legacy prefix so both / and /legacy/* work
    if (pathname.startsWith("/legacy")) pathname = pathname.slice("/legacy".length) || "/";
    if (pathname === "/") pathname = "/index.html";

    let filePath = safeJoin(ROOT, pathname);
    if (!filePath) {
      res.writeHead(403); res.end("Forbidden"); return;
    }

    fs.stat(filePath, (err, stat) => {
      if (err || !stat) {
        // SPA fallback — serve index.html for all unrecognised paths
        filePath = path.join(ROOT, "index.html");
      } else if (stat.isDirectory()) {
        filePath = path.join(filePath, "index.html");
      }

      const ext = path.extname(filePath).toLowerCase();
      const type = MIME[ext] || "application/octet-stream";
      res.writeHead(200, {
        "content-type": type,
        "cache-control": ext === ".html" ? "no-cache" : "public, max-age=3600",
      });
      fs.createReadStream(filePath).pipe(res);
    });
  } catch (e) {
    res.writeHead(500); res.end("Server error");
  }
});

server.listen(PORT, () => {
  console.log(`Static server listening on :${PORT}, serving ${ROOT}`);
});
