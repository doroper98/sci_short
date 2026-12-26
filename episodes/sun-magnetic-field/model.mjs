// 125 태양 자기장 — 모형. 장면은 여기 값만 쓴다.
// 1) 차등 자전: Snodgrass & Ulrich 1990(도플러), 별 기준 도/일. 적도 24.5일, 위도 80도 33.9일.
// 2) 감김: 자기력선이 플라스마에 붙들려 위도마다 제 빠르기로 돈다(운동학 모형, 되먹임·확산 없음). 처음 = 남북으로 곧은 선.
// 3) 세기: 동서로 늘어난 만큼 세진다. B/B0 = √(1 + (cosλ·dΩ/dλ·T)²) (균일한 속도의 감김, 위도 35도에서 잼).
export const D2R = Math.PI / 180;
export const omega = lat => { const s = Math.sin(lat) ** 2; return 14.713 - 2.396 * s - 1.787 * s * s; };
export const dOmega = lat => { const s = Math.sin(lat), c = Math.cos(lat); return -(2 * 2.396 * s * c + 4 * 1.787 * s ** 3 * c); };
export const period = lat => 360 / omega(lat);
export const shear = (lat, T, ref = omega(45 * D2R)) => (omega(lat) - ref) * T * D2R;
export const gain = (lat, T) => Math.hypot(1, Math.cos(lat) * dOmega(lat) * D2R * T);
export const lapDays = 360 / (omega(0) - omega(80 * D2R));
export const TW = 340;      // 감기는 장면이 보여 주는 날 수(약 11개월)
// 4) 흑점 수(모식): 빨리 늘고 천천히 주는 모양. 꼭대기는 주기의 약 0.43(2019-12 시작, 2024-10 꼭대기 — SIDC)
export const spots = u => { if (u <= 0 || u >= 1) return 0; const a = 1.75, b = 2.35, m = a / (a + b); return (u / m) ** a * ((1 - u) / (1 - m)) ** b; };
export const uMax = 1.75 / (1.75 + 2.35);
/** 극의 자기장(모식): 주기 k 의 시작에서 +1, 흑점이 가장 많은 무렵 0 을 지나 −1 */
export const polar = u => { const k = Math.floor(u), q = u - k, s = k % 2 ? -1 : 1; return s * -Math.tanh((q - uMax - 0.01) / 0.07) / Math.tanh((uMax + 0.01) / 0.07) * (q < uMax ? 1 : Math.tanh((uMax + 0.01) / 0.07)); };
/** 흑점이 생기는 위도(도): 30 → 8 */
export const beltLat = u => 30 - 22 * Math.min(1, Math.max(0, u)) ** 0.8;
if (process.argv[1]?.endsWith('model.mjs')) console.log({eq: period(0), p80: period(80 * D2R), pole: period(90 * D2R), lapDays, gain35: gain(35 * D2R, TW), uMax, p: [0, .3, uMax, .6, 1, 1.4, 1.9].map(polar)});
