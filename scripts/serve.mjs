// Serves a built site folder on 127.0.0.1 with the headers from its _headers file, like a static host.
// Usage: node scripts/serve.mjs [folder=repository root] [port=4173]
import http from 'node:http';
import {readFileSync, existsSync, statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const dir = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const port = Number(process.argv[3] || 4173);
const headers = {};
const headerFile = path.join(dir, '_headers');
if (existsSync(headerFile)) {
  for (const line of readFileSync(headerFile, 'utf8').split('\n')) {
    const m = line.match(/^\s+([A-Za-z-]+):\s*(.+)$/);
    if (m) headers[m[1]] = m[2].trim();
  }
}
const types = {'.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8'};

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
  const file = path.resolve(dir, rel);
  const inside = file.startsWith(dir + path.sep);
  if (!inside || rel === '_headers' || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8', ...headers});
    return res.end('Not found');
  }
  res.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream', ...headers});
  res.end(readFileSync(file));
}).listen(port, '127.0.0.1', () => console.log(`Serving ${dir} at http://127.0.0.1:${port}/ with ${Object.keys(headers).length} headers from _headers`));
