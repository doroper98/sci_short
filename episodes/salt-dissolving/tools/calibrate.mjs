// 개발용: 모형의 포화 녹은 양(뒤쪽 40% 평균)을 잰다. node tools/calibrate.mjs BAL|STILL|STIR|HOT [nu] [steps]
import * as M from '../model.mjs';
const w = process.argv[2] || 'BAL', cfg = {...M[w + '_CFG']};
if (process.argv[3]) cfg.nu = +process.argv[3]; if (process.argv[4]) cfg.steps = +process.argv[4];
const t0 = Date.now(), s = M.simulate(cfg), G = M.gauges(s), n = G.g.length;
let a = 0, m = 0; for (let f = Math.floor(n * 0.6); f < n; f++) { a += G.g[f]; m++; }
const reach = G.g.findIndex(v => v >= 0.9 * a / m);
let o = ''; for (let f = 0; f < n; f += Math.ceil(n / 20)) o += G.g[f].toFixed(1) + ' ';
console.log(w, 'nu', cfg.nu, 'plateau', (a / m).toFixed(1), 'reach90% step', reach * s.stride, 'NW', s.NW, 'cr', s.counts.at(-1).crystal + '/' + s.NI, (Date.now() - t0) / 1000 + 's\n ', o);
