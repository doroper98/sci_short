// 3D 시안 한 장: node tools/look.mjs OUT.jpg CODE.js [--scale 0.6]  (CODE 는 페이지 안에서 돈다: st, U, Mo, THREE, world). 여러 벌이면 OUT CODE OUT CODE …
import fs from 'node:fs'; import {open3d} from '../gl/browser.mjs';
const a = process.argv.slice(2), i = a.indexOf('--scale'), scale = i >= 0 ? +a.splice(i, 2)[1] : 0.6, b = await open3d({scale});
for (let k = 0; k < a.length; k += 2) { const t = Date.now(); await b.eval(`(()=>{${fs.readFileSync(a[k + 1], 'utf8')}\n})()`); await b.jpg(a[k]); console.log(a[k], Date.now() - t, 'ms'); } await b.close();
