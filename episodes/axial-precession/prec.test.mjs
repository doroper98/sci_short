// node episodes/axial-precession/prec.test.mjs — 세차 보조 수학의 검산(역사 기록·알려진 값과 견줌). 실패하면 exit 1.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import * as M from './model.mjs'; import * as P from './prec.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const D = M.load(JSON.parse(fs.readFileSync(path.join(HERE, 'stars.json'), 'utf8')));
const star = (con, bayer) => D.all.find(s => s.con === con && s.bayer === bayer);
let bad = 0;
const ok = (name, cond, got) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${name} — ${got}`); if (!cond) bad++; };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

const polaris = star('UMi', 'Alp'), thuban = star('Dra', 'Alp'), vega = star('Lyr', 'Alp'), spica = star('Vir', 'Alp');
// 1. 북극성: 지금 0.74°, 2100년경 0.46°
ok('폴라리스 지금', near(P.poleSep(polaris, 0), 0.74, 0.05), P.poleSep(polaris, 0).toFixed(2) + '°');
const cp = P.closest(polaris, -500, 500); ok('폴라리스 가장 가까운 때', near(cp.years, 100, 40) && near(cp.sep, 0.46, 0.05), `${cp.years}년 뒤 ${cp.sep.toFixed(2)}°`);
// 2. 투반: 기원전 약 2800년에 0.2° 안
const ct = P.closest(thuban, -6000, -3000); ok('투반 가장 가까운 때', near(ct.years, -4830, 120) && ct.sep < 0.3, `${ct.years}년 ${ct.sep.toFixed(2)}°`);
ok('투반 4,550년 전', near(P.poleSep(thuban, -4550), 1.6, 0.2), P.poleSep(thuban, -4550).toFixed(2) + '°');
// 3. 직녀성: 약 1만 1,700년 뒤 4°
const cv = P.closest(vega, 8000, 16000); ok('직녀성 가장 가까운 때', near(cv.years, 11700, 300) && near(cv.sep, 4.0, 0.6), `${cv.years}년 뒤 ${cv.sep.toFixed(2)}°`);
// 4. 히파르코스: 스피카는 추분점의 서쪽 8°(기원전 280년경) → 6°(기원전 129년)
const spicaFromAutumn = y => { const d = P.lonOfDate(M.at(spica, y).unit, y) - 180; return d; };
ok('스피카–추분점, 기원전 280년', near(spicaFromAutumn(-2280), -8, 0.5), spicaFromAutumn(-2280).toFixed(2) + '°');
ok('스피카–추분점, 기원전 129년', near(spicaFromAutumn(-2129), -6, 0.5), spicaFromAutumn(-2129).toFixed(2) + '°');
ok('스피카–추분점, 지금', near(spicaFromAutumn(0), 23.84, 0.1), spicaFromAutumn(0).toFixed(2) + '°');
// 5. 춘분점 방향: J2000 에서 +x, 2천 년 전에는 J2000 황경 약 27.9°(양자리 서쪽 끝 — γ Ari 33.2° 의 서쪽)
const e0 = P.equinoxAt(0); ok('춘분점 J2000', near(e0[0], 1, 1e-9), e0.map(x => x.toFixed(6)).join(', '));
ok('춘분점 2천 년 전의 J2000 황경', near(P.eclOf(P.equinoxAt(-2000)).lon, 27.94, 0.05), P.eclOf(P.equinoxAt(-2000)).lon.toFixed(2) + '°');
ok('밀린 각 = shiftDeg', near(P.shiftDeg(2000), 27.94, 0.05), P.shiftDeg(2000).toFixed(2) + '°');
// 6. 황도 좌표 왕복, 하루 회전
const u = P.eclToUnit(203.84, -2.05), back = P.eclOf(u); ok('황도 좌표 왕복', near(back.lon, 203.84, 1e-6) && near(back.lat, -2.05, 1e-6), `${back.lon.toFixed(4)}, ${back.lat.toFixed(4)}`);
ok('스피카의 J2000 황경', near(P.eclOf(M.at(spica, 0).unit).lon, 203.84, 0.05), P.eclOf(M.at(spica, 0).unit).lon.toFixed(2) + '°');
const s0 = M.unitOf(30, 60), s6 = P.dailySky(s0, 0, 6); ok('하루 회전: 6시간에 적경 −90°쯤, 적위 그대로', near(M.radecOf(s6).dec, 60, 1e-6) && near((M.radecOf(s6).ra + 360) % 360, (30 - 90 * 24 / P.SIDEREAL_DAY_HR + 360) % 360, 1e-6), `ra ${M.radecOf(s6).ra.toFixed(2)} dec ${M.radecOf(s6).dec.toFixed(2)}`);
// 화면에서 반시계 방향인지: 극 중심 투영에서 각이 늘어나는가(수학 좌표, y 위)
const pr = v => M.proj({ra: 0, dec: 90}, v, {scale: 1}); const a0 = pr(s0), a1 = pr(P.dailySky(s0, 0, 1));
const ang = p => Math.atan2(-p.y, p.x); let dAng = ang(a1) - ang(a0); if (dAng < -Math.PI) dAng += 2 * Math.PI;
ok('하루 회전은 화면에서 반시계 방향', dAng > 0, (dAng * 180 / Math.PI).toFixed(2) + '°/시간');
// 7. 세차의 방향: 황도의 북극에서 내려다보아 시계 방향(J2000 황도 좌표에서 극의 황경이 줄어든다)
const l0 = P.eclOf(P.poleAt(0).unit).lon, l1 = P.eclOf(P.poleAt(1000).unit).lon;
ok('극의 황경은 줄어든다(시계 방향)', ((l0 - l1 + 360) % 360) > 0 && ((l0 - l1 + 360) % 360) < 20, `${l0.toFixed(2)}° → ${l1.toFixed(2)}°`);
ok('극은 늘 황도의 북극에서 23.44°', near(M.sep(P.K, P.poleAt(7777).unit), 23.44, 1e-6), M.sep(P.K, P.poleAt(7777).unit).toFixed(4) + '°');
// 8. 적도 위의 점은 극에서 90°
ok('적도의 점', near(M.sep(P.poleAt(-2129).unit, P.equatorPoint(-2129, 73)), 90, 1e-6) && near(M.sep(P.equatorPoint(-2129, 180), P.equinoxAt(-2129, 'autumnal')), 0, 1e-6), 'ok');
console.log(bad ? `\n${bad}개 실패` : '\n모두 통과'); process.exit(bad ? 1 : 0);
