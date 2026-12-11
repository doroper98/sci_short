// 개발용: 시뮬레이션 하나를 돌려 녹은 양을 찍는다. node tools/sim_test.mjs BAL|HOOK|STILL|STIR|HOT [nu]
import * as M from '../model.mjs';
const which = process.argv[2] || 'BAL', nu = process.argv[3] ? +process.argv[3] : null;
const cfg = {...M[which + '_CFG']}; if (nu) cfg.nu = nu; if (process.argv[4]) cfg.steps = +process.argv[4];
const t0 = Date.now(), s = M.simulate(cfg);
console.log(which, 'NW', s.NW, 'NI', s.NI, 'time', (Date.now() - t0) / 1000, 's', 'frames', s.frames.length, 'events', s.events.length);
const G = M.gauges(s);
for (let f = 0; f < s.counts.length; f += Math.max(1, Math.floor(s.counts.length / 25))) {
  const c = s.counts[f]; console.log(f, 'step', c.step, 'na', c.na, 'cl', c.cl, 'cr', c.crystal, 'g', G.g[f].toFixed(1), 'off', G.off[f].toFixed(3), 'on', G.on[f].toFixed(3));
}
console.log('first events', s.events.slice(0, 6).map(e => `${e.step}:${e.type}:${e.cl ? 'Cl' : 'Na'}:n${e.n}`).join(' '));
