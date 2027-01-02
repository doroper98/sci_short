// 헤드리스 크롬(SwiftShader WebGL2)으로 3D 층을 그린다. CHROME_PATH 가 있으면 그것을, 없으면 @sparticuz/chromium 을 쓴다.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {createRequire} from 'node:module';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../../..'), TOOLS = process.env.GL_TOOLS || '/home/user/sonar/env';
const THREE_DIR = path.join(ROOT, 'pipeline/render/node_modules/three'), MIME = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png'};
export async function open3d({scale = 1, log = true} = {}) {
  const req = createRequire(path.join(TOOLS, 'x.js')), {chromium} = req('playwright-core'), spart = (await import(path.join(TOOLS, 'node_modules/@sparticuz/chromium/build/index.js')).catch(async () => ({default: req('@sparticuz/chromium')}))).default;
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u.startsWith('/three/') ? path.join(THREE_DIR, u.slice(7)) : path.join(HERE, '..', u); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store'}); fs.createReadStream(f).pipe(r); });
  await new Promise(k => srv.listen(0, '127.0.0.1', k));
  const b = await chromium.launch({executablePath: process.env.CHROME_PATH || await spart.executablePath(), headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--js-flags=--max-old-space-size=3000']}), p = await b.newPage({viewport: {width: 1080, height: 1920}});
  p.on('console', m => { const s = m.text(); if (log && !/GPU stall|favicon|404/.test(s)) console.log('  [3d]', s.slice(0, 1800)); }); p.on('pageerror', e => console.log('  [3d 오류]', e.stack || e.message)); p.setDefaultTimeout(180000);
  await p.goto(`http://127.0.0.1:${srv.address().port}/gl/page.html?scale=${scale}`); await p.waitForFunction('window.ready', null, {timeout: 120000});
  return {page: p, eval: (f, a) => p.evaluate(f, a), jpg: async (out, q = 0.96) => { const s = await p.evaluate(q => shotJpg(q), q), d = Buffer.from(s.slice(s.indexOf(',') + 1), 'base64'); if (out) fs.writeFileSync(out, d); return d; }, close: async () => { await b.close(); srv.close(); }};
}
