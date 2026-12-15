import http from 'node:http';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { NaiveMonolithBackend } from './src/without-pattern/NaiveMonolithBackend.js';
import { BroadleafCheckoutEngine } from './src/with-pattern/core/checkout/BroadleafCheckoutEngine.js';
import { createRunnerHandler, handleSingleModeRequest, sendJson } from './src/appHandler.js';

export function createSingleWebServer(mode) {
  const backend = mode === 'broadleaf' ? new BroadleafCheckoutEngine() : new NaiveMonolithBackend();
  return http.createServer(async (req, res) => {
    try {
      if (req.url === '/favicon.ico') {
        res.writeHead(204);
        return res.end();
      }
      const reqUrl = new URL(req.url, 'http://127.0.0.1');
      return await handleSingleModeRequest(mode, backend, req, res, reqUrl.pathname);
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  });
}

export function createAppServer() {
  return http.createServer(createRunnerHandler());
}

function openBrowserUrl(url) {
  if (process.platform === 'win32') {
    exec(`start "" "${url}"`, { shell: 'cmd.exe' });
  } else if (process.platform === 'darwin') {
    exec(`open "${url}"`);
  } else {
    exec(`xdg-open "${url}"`);
  }
}

async function isOurServerRunning(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    if (!res.ok) return false;
    const data = await res.json();
    return data && data.ok === true;
  } catch {
    return false;
  }
}

function listenWithFallback(srv, preferredPort) {
  return new Promise((resolve) => {
    srv.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        srv.listen(0, '127.0.0.1', () => resolve(srv.address().port));
      } else {
        throw err;
      }
    });
    srv.listen(preferredPort, '127.0.0.1', () => resolve(srv.address().port));
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const shouldOpen = process.argv.includes('--open');
  const mainPort = Number(process.env.PORT || 3456);

  if (await isOurServerRunning(mainPort)) {
    const url = `http://127.0.0.1:${mainPort}`;
    console.log(`Server da chay san tai: ${url}`);
    if (shouldOpen) openBrowserUrl(url);
  } else {
    const runnerServer = createAppServer();
    const naiveServer = createSingleWebServer('naive');
    const broadleafServer = createSingleWebServer('broadleaf');

    const [pMain, pA, pB] = await Promise.all([
      listenWithFallback(runnerServer, mainPort),
      listenWithFallback(naiveServer, 3451),
      listenWithFallback(broadleafServer, 3452),
    ]);

    const mainUrl = `http://127.0.0.1:${pMain}`;
    console.log(`Trang Doi Chieu Song Song: ${mainUrl}`);
    console.log(`  - Web A (Khong Design Pattern): http://127.0.0.1:${pA}`);
    console.log(`  - Web B (Co Design Pattern):    http://127.0.0.1:${pB}`);
    console.log('Nhan Ctrl+C de dung server.');
    if (shouldOpen) openBrowserUrl(mainUrl);
  }
}
