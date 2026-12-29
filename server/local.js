// Runs the built site and the backend together on your computer: npm run build, then npm start.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const root = join(import.meta.dirname, '..');
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
createServer(async (q, r) => {
  try {
    const path = new URL(q.url, 'http://x').pathname, m = path.match(/^\/api\/([a-z]+)$/);
    if (m && existsSync(join(root, 'api', m[1] + '.js'))) {
      const parts = []; for await (const c of q) parts.push(c);
      const f = (await import(`../api/${m[1]}.js`))[q.method]; if (!f) { r.writeHead(405); return r.end(); }
      const a = await f(new Request(`http://${q.headers.host}${q.url}`, { method: q.method, headers: q.headers, ...(q.method !== 'GET' && { body: Buffer.concat(parts) }) }));
      r.writeHead(a.status, Object.fromEntries(a.headers)); return r.end(Buffer.from(await a.arrayBuffer()));
    }
    const file = normalize(path === '/' ? '/index.html' : path).replace(/^(\.\.[/\\])+/, '');
    const body = await readFile(join(root, 'dist', file)); r.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }); r.end(body);
  } catch (e) { r.writeHead(e.code === 'ENOENT' ? 404 : 500); r.end(); }
}).listen(+process.env.PORT || 3000, () => console.log(`Samudra Nestham: http://localhost:${process.env.PORT || 3000}`));
