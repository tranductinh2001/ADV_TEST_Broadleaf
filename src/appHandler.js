import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOG_PRODUCTS } from './common/models.js';
import { NaiveMonolithBackend } from './without-pattern/NaiveMonolithBackend.js';
import { BroadleafCheckoutEngine } from './with-pattern/core/checkout/BroadleafCheckoutEngine.js';
import { getRealCodeMetrics, getSourceComparisonPayload } from './metrics.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PUBLIC_DIR = path.resolve(__dirname, '../public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

export function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

export async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

function serveStaticFile(res, filePath, replacements = null) {
  const safePath = path.normalize(filePath);
  if (!safePath.startsWith(PUBLIC_DIR) || !fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not Found');
  }
  const ext = path.extname(safePath);
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  let content = fs.readFileSync(safePath);
  if (replacements && ext === '.html') {
    let html = content.toString('utf8');
    for (const [k, v] of Object.entries(replacements)) {
      html = html.replaceAll(k, v);
    }
    content = Buffer.from(html, 'utf8');
  }
  res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store' });
  res.end(content);
}

export async function handleSingleModeRequest(mode, backend, req, res, subPath) {
  const isBroadleaf = mode === 'broadleaf';

  if (subPath === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, mode });
  }
  if (subPath === '/api/catalog' && req.method === 'GET') {
    return sendJson(res, 200, { mode, products: CATALOG_PRODUCTS });
  }
  if (subPath === '/api/checkout' && req.method === 'POST') {
    const opts = await readJsonBody(req);
    const result = await backend.processCheckout(opts);
    return sendJson(res, 200, result);
  }
  if (subPath === '/api/admin/metadata' && req.method === 'POST') {
    const opts = await readJsonBody(req);
    return sendJson(res, 200, backend.adminMetadataQuery(opts.metadataKind || 'adorned'));
  }
  if (subPath === '/api/admin/rule-filter' && req.method === 'POST') {
    const opts = await readJsonBody(req);
    return sendJson(res, 200, backend.adminRuleAndFilterTest(opts));
  }

  const targetFile = subPath === '/' || subPath === '/index.html' ? 'shop.html' : subPath.replace(/^\/+/, '');
  return serveStaticFile(res, path.join(PUBLIC_DIR, targetFile), {
    '__APP_MODE__': mode,
    '__APP_BADGE__': isBroadleaf
      ? 'PHIÊN BẢN B · CÓ DESIGN PATTERN (BROADLEAF-STYLE)'
      : 'PHIÊN BẢN A · KHÔNG DESIGN PATTERN (CODE-FIRST)',
    '__APP_BADGE_CLASS__': isBroadleaf ? 'badge-teal' : 'badge-orange',
  });
}

export function createRunnerHandler() {
  const naiveBackend = new NaiveMonolithBackend();
  const broadleafBackend = new BroadleafCheckoutEngine();

  return async function handleRunnerRequest(req, res) {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = reqUrl.pathname;

      if (pathname === '/favicon.ico') {
        res.writeHead(204);
        return res.end();
      }
      if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, { ok: true, mode: 'runner' });
      }
      if (pathname === '/api/metrics' && req.method === 'GET') {
        return sendJson(res, 200, getRealCodeMetrics());
      }
      if (pathname === '/api/sources' && req.method === 'GET') {
        return sendJson(res, 200, getSourceComparisonPayload());
      }
      if (pathname === '/api/compare' && req.method === 'POST') {
        const options = await readJsonBody(req);
        const [withoutPattern, withPattern] = await Promise.all([
          naiveBackend.processCheckout(options),
          broadleafBackend.processCheckout(options),
        ]);
        return sendJson(res, 200, {
          options,
          withoutPattern,
          withPattern,
          metrics: getRealCodeMetrics(),
        });
      }

      if (pathname === '/naive' || pathname.startsWith('/naive/')) {
        const sub = pathname === '/naive' ? '/' : pathname.slice('/naive'.length);
        return await handleSingleModeRequest('naive', naiveBackend, req, res, sub);
      }
      if (pathname === '/broadleaf' || pathname.startsWith('/broadleaf/')) {
        const sub = pathname === '/broadleaf' ? '/' : pathname.slice('/broadleaf'.length);
        return await handleSingleModeRequest('broadleaf', broadleafBackend, req, res, sub);
      }

      const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      return serveStaticFile(res, path.join(PUBLIC_DIR, relPath));
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  };
}
