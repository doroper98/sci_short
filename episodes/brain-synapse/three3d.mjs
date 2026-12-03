// 79 뇌의 용량과 시냅스 — 3D 층 구동기(Node). PLAN.md 6.1절.
// 로컬 http 서버(127.0.0.1, 임의 포트)가 scene3d.html·scene3d.js·model.mjs·three 를 주고 POST /frame 으로 그림을 받는다.
// 헤드리스 크롬(Playwright, WebGL = SwiftShader)은 처음 필요할 때 띄운다 — 모두 캐시에 있으면 띄우지 않는다.
//
//   import {open3d} from './three3d.mjs';
//   const R = await open3d();                       // {cacheDir} 선택
//   const L = await R.frame({cam:{…}, cut:1, tau:0.4, fires:[{t0:0, slots:[1,0]}], grow:0, phase:0, anchors:['hero1']});
//   // L = {color: Uint8ClampedArray(1080*1920*4, 위→아래, 곧은 알파), mask: Uint8Array(540*960), anchors, pxPerNm, cached}
//   await R.close();
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import zlib from 'node:zlib'; import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url'; import {createRequire} from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const THREE_DIR = path.join(ROOT, 'pipeline/render/node_modules/three/build');
export const W = 1080, H = 1920, MW = 540, MH = 960;
export const DEFAULT_CACHE = path.join(ROOT, 'outputs/brain-synapse/cache3d');
const SOURCES = ['model.mjs', 'scene3d.js', 'scene3d.html'];

/** 인자의 수를 소수 넷째 자리로 반올림한 사본(페이지와 캐시 키에 똑같이 쓴다). */
export function roundArgs(v) {
  if (typeof v === 'number') { const r = Math.round(v * 1e4) / 1e4; return Object.is(r, -0) ? 0 : r; }
  if (Array.isArray(v)) return v.map(roundArgs);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).sort()) if (v[k] !== undefined) o[k] = roundArgs(v[k]); return o; }
  return v;
}
let SRC_HASH = null;
export function sourceHash() {
  if (!SRC_HASH) { const h = crypto.createHash('sha1'); for (const f of SOURCES) h.update(f + '\0').update(fs.readFileSync(path.join(HERE, f))); SRC_HASH = h.digest('hex'); }
  return SRC_HASH;
}
/** 캐시 키 = sha1(반올림한 인자 JSON + 원본 파일 해시). id 는 키에 넣지 않는다. */
export function cacheKey(p) { const {id, ...rest} = p; return crypto.createHash('sha1').update(JSON.stringify(roundArgs(rest)) + '|' + sourceHash()).digest('hex'); }

function writeCache(file, head, color, mask) {
  const hb = Buffer.from(JSON.stringify(head)), len = Buffer.alloc(4); len.writeUInt32LE(hb.length);
  const z = zlib.deflateSync(Buffer.concat([len, hb, Buffer.from(color.buffer, color.byteOffset, color.byteLength), Buffer.from(mask.buffer, mask.byteOffset, mask.byteLength)]), {level: 1});
  const tmp = file + '.' + process.pid + '.tmp'; fs.writeFileSync(tmp, z); fs.renameSync(tmp, file);   // 병렬로 구워도 반쯤 쓴 파일을 읽지 않게
}
function readCache(file) {
  const b = zlib.inflateSync(fs.readFileSync(file)), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n).toString());
  const off = 4 + n, color = new Uint8ClampedArray(b.buffer, b.byteOffset + off, W * H * 4), mask = new Uint8Array(b.buffer, b.byteOffset + off + W * H * 4, MW * MH);
  return {...head, color, mask};
}
/** 페이지가 보낸 원본(아래→위, 미리 곱한 알파) → 위→아래, 곧은 알파. */
function unpack(buf) {
  const src = new Uint8Array(buf.buffer, buf.byteOffset, W * H * 4), msrc = new Uint8Array(buf.buffer, buf.byteOffset + W * H * 4, MW * MH);
  const color = new Uint8ClampedArray(W * H * 4), mask = new Uint8Array(MW * MH), row = W * 4;
  for (let y = 0; y < H; y++) {
    const so = (H - 1 - y) * row, d = y * row;
    color.set(src.subarray(so, so + row), d);
    for (let i = d + 3, e = d + row; i < e; i += 4) {
      const a = color[i];
      if (a > 0 && a < 255) { const k = 255 / a; color[i - 3] = Math.min(255, color[i - 3] * k); color[i - 2] = Math.min(255, color[i - 2] * k); color[i - 1] = Math.min(255, color[i - 1] * k); }
    }
  }
  for (let y = 0; y < MH; y++) mask.set(msrc.subarray((MH - 1 - y) * MW, (MH - y) * MW), y * MW);
  return {color, mask};
}

export async function open3d({cacheDir = DEFAULT_CACHE, cache = true, launchArgs = null} = {}) {
  if (!fs.existsSync(path.join(THREE_DIR, 'three.module.js'))) throw new Error('three.js 가 없습니다: (cd pipeline/render && npm install)');
  if (cache) fs.mkdirSync(cacheDir, {recursive: true});
  const stats = {hits: 0, misses: 0, render: 0, post: 0, unpack: 0, cacheRead: 0, cacheWrite: 0, launch: 0};
  let server = null, port = 0, browser = null, page = null, nextId = 1;
  const pending = new Map(), errs = [];
  const types = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript'};
  async function start() {
    if (page) return;
    const t0 = performance.now();
    server = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://x');
      if (req.method === 'POST' && u.pathname === '/frame') {
        const chunks = []; req.on('data', c => chunks.push(c));
        req.on('end', () => { const id = u.searchParams.get('id'), w = pending.get(id); if (w) w.resolve(Buffer.concat(chunks)); res.writeHead(204); res.end(); });
        return;
      }
      let f = null;
      if (u.pathname === '/' || u.pathname === '/scene3d.html') f = path.join(HERE, 'scene3d.html');
      else if (u.pathname === '/scene3d.js' || u.pathname === '/model.mjs') f = path.join(HERE, u.pathname.slice(1));
      else if (u.pathname.startsWith('/three/')) { const n = path.basename(u.pathname); f = path.join(THREE_DIR, n); }
      if (!f || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, {'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store'}); res.end(fs.readFileSync(f));
    });
    await new Promise(r => server.listen(0, '127.0.0.1', r)); port = server.address().port;
    const require = createRequire(import.meta.url);
    let chromium; try { ({chromium} = require('playwright')); } catch (e) { throw new Error('3D 층에는 Playwright 와 Chromium 이 필요합니다: ' + e.message); }
    browser = await chromium.launch(launchArgs ? {args: launchArgs} : {});
    page = await browser.newPage();
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); else if (process.env.S3D_LOG) console.log('[page]', m.text()); });
    await page.goto(`http://127.0.0.1:${port}/scene3d.html`);
    try { await page.waitForFunction('window.ready === true', null, {timeout: 60000}); }
    catch (e) { throw new Error('3D 장면이 뜨지 않았습니다: ' + (errs.join(' | ') || e.message)); }
    if (errs.length) throw new Error('3D 장면 오류: ' + errs.join(' | '));
    stats.launch = performance.now() - t0;
  }
  return {
    stats,
    /** p → {color, mask, anchors, pxPerNm, cached} */
    async frame(p) {
      const q = roundArgs(p), key = cacheKey(q), file = path.join(cacheDir, key + '.bin');
      if (cache && fs.existsSync(file)) {
        const t0 = performance.now();
        try { const r = readCache(file); stats.hits++; stats.cacheRead += performance.now() - t0; return {...r, cached: true}; } catch { /* 깨진 파일은 다시 그린다 */ }
      }
      await start();
      const id = String(nextId++);
      const got = new Promise((resolve, reject) => pending.set(id, {resolve, reject}));
      const r = await page.evaluate(a => window.frame(a), {...q, id});
      if (errs.length) throw new Error('3D 장면 오류: ' + errs.join(' | '));
      const buf = await got; pending.delete(id);
      if (buf.length !== W * H * 4 + MW * MH) throw new Error(`3D 층 크기가 맞지 않습니다: ${buf.length}`);
      const t1 = performance.now(), {color, mask} = unpack(buf), t2 = performance.now();
      stats.misses++; stats.render += r.ms.render; stats.post += r.ms.post; stats.unpack += t2 - t1;
      const head = {anchors: r.anchors, pxPerNm: r.pxPerNm};
      if (cache) { writeCache(file, head, color, mask); stats.cacheWrite += performance.now() - t2; }
      return {...head, color, mask, cached: false, ms: {...r.ms, unpack: t2 - t1}};
    },
    /** 개발용: 페이지에서 함수를 돌린다. */
    async evaluate(fn, a) { await start(); return page.evaluate(fn, a); },
    /** 캐시에 있는가(브라우저를 띄우지 않음). */
    has(p) { return cache && fs.existsSync(path.join(cacheDir, cacheKey(roundArgs(p)) + '.bin')); },
    async close() { if (browser) await browser.close(); if (server) await new Promise(r => server.close(r)); browser = page = server = null; },
  };
}
