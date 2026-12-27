// Local preview of the site: node test/serve.mjs  ->  http://127.0.0.1:4173
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../web/", import.meta.url));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const { headers } = JSON.parse(await readFile(join(root, "vercel.json"), "utf8"));

createServer(async (req, res) => {
  const path = normalize(req.url.split("?")[0]).replace(/^[\\/]+/, "") || "index.html";
  try {
    const body = await readFile(join(root, path));
    for (const { key, value } of headers[0].headers) res.setHeader(key, value);
    res.setHeader("Content-Type", types[extname(path)] ?? "application/octet-stream");
    res.end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(4173, "127.0.0.1");
