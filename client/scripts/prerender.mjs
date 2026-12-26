import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');
const indexPath = path.join(distDir, 'index.html');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function startStaticServer() {
  const server = http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let filePath = path.join(distDir, decodeURIComponent(reqUrl.pathname));
      if (filePath.endsWith(path.sep)) {
        filePath = path.join(filePath, 'index.html');
      }
      let data;
      try {
        const stat = await fs.stat(filePath);
        if (stat.isDirectory()) {
          filePath = path.join(filePath, 'index.html');
        }
        data = await fs.readFile(filePath);
      } catch {
        filePath = indexPath;
        data = await fs.readFile(indexPath);
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(data);
    } catch (err) {
      res.writeHead(500);
      res.end(String(err));
    }
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({ server, port: address.port });
    });
  });
}

async function prerender() {
  const { server, port } = await startStaticServer();
  const browser = await chromium.launch();

  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

    // Block external network requests during pre-render so builds are deterministic and offline-safe.
    await page.route('**/*', (route) => {
      const url = route.request().url();
      if (url.startsWith(`http://127.0.0.1:${port}`) || url.startsWith('data:') || url.startsWith('blob:')) {
        return route.continue();
      }
      return route.abort();
    });

    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('main h1', { timeout: 15000 });
    await page.waitForTimeout(300);

    const rootHtml = await page.evaluate(() => {
      const root = document.getElementById('root');
      return root ? root.innerHTML : '';
    });

    if (!rootHtml || !rootHtml.includes('<h1')) {
      throw new Error('Pre-render failed: #root did not contain expected landing page content.');
    }

    const originalHtml = await fs.readFile(indexPath, 'utf-8');
    const updatedHtml = originalHtml.replace('<div id="root"></div>', `<div id="root">${rootHtml}</div>`);
    if (updatedHtml === originalHtml) {
      throw new Error('Pre-render failed: could not locate <div id="root"></div> placeholder in dist/index.html.');
    }

    await fs.writeFile(indexPath, updatedHtml, 'utf-8');
    console.log(`Pre-rendered / into dist/index.html (${rootHtml.length} chars)`);
  } finally {
    await browser.close();
    server.close();
  }
}

prerender().catch((err) => {
  console.error(err);
  process.exit(1);
});
