// Serves this folder, three.js and the public folder, so the pages that draw can import them.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const here = new URL(".", import.meta.url).pathname;
const root = process.env.PROJECT ?? path.resolve(here, "../..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp" };

export const serve = () =>
  new Promise((ready) => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split("?")[0]);
      const file = url.startsWith("/three/") ? path.join(root, "node_modules/three", url.slice(7)) : path.join(here, url);
      if (url.includes("..")) return res.writeHead(403).end();
      fs.readFile(file, (error, data) => (error ? res.writeHead(404).end() : (res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" }), res.end(data))));
    });
    server.listen(0, "127.0.0.1", () => ready({ url: `http://127.0.0.1:${server.address().port}/page.html`, close: () => server.close() }));
  });
