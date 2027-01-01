/**
 * Zero-dependency local HTTP preview server for JW-002 Willow Dock Fishing.
 * Usage:
 *   npm run preview
 *   node preview/serve.mjs --port=4173 [--three-dir=/path/to/three]
 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
};

const here = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(here, '..');

function parseArgs(argv) {
  const opts = { port: Number(process.env.PORT || 4173), threeDir: process.env.THREE_DIR || null };
  for (const arg of argv) {
    if (arg.startsWith('--port=')) opts.port = Number(arg.slice('--port='.length));
    if (arg.startsWith('--three-dir=')) opts.threeDir = resolve(arg.slice('--three-dir='.length));
  }
  return opts;
}

const { port, threeDir } = parseArgs(process.argv.slice(2));

async function resolveFilePath(urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split('?')[0]);
  const relPath = cleanPath === '/' ? '/preview/index.html' : cleanPath;

  // Optional external three directory override (allows testing without node_modules in submission dir)
  if (threeDir && relPath.startsWith('/node_modules/three/')) {
    const sub = normalize(relPath.slice('/node_modules/three/'.length)).replace(/^(\.\.[/\\])+/, '');
    const externalCandidate = resolve(threeDir, sub);
    if (externalCandidate.startsWith(threeDir)) {
      try {
        const s = await stat(externalCandidate);
        if (s.isFile()) return externalCandidate;
      } catch (_err) {
        // fall through to standard resolution
      }
    }
  }

  const normalized = normalize(relPath).replace(/^[/\\]+/, '');
  const fullPath = resolve(rootDir, normalized);
  if (!fullPath.startsWith(rootDir)) {
    return null;
  }

  try {
    const info = await stat(fullPath);
    if (info.isDirectory()) {
      const idx = join(fullPath, 'index.html');
      const idxInfo = await stat(idx);
      return idxInfo.isFile() ? idx : null;
    }
    return info.isFile() ? fullPath : null;
  } catch (_err) {
    return null;
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  const filePath = await resolveFilePath(req.url || '/');
  if (!filePath) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  try {
    const data = await readFile(filePath);
    const ext = extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    if (req.method === 'HEAD') res.end();
    else res.end(data);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`Server Error: ${err.message}`);
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Willow Dock Fishing preview server running:`);
  console.log(`  Main preview : http://127.0.0.1:${port}/preview/index.html`);
  console.log(`  Blank host   : http://127.0.0.1:${port}/preview/blank-host.html`);
});
