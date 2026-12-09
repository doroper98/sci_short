# stars.json 을 만든 스크립트: python3 episodes/geminids/tools/make_stars.py episodes/constellation-drift/stars.json episodes/geminids/stars.json
# 별 자료: HYG Database v4.1 (astronexus), CC BY-SA 4.0. 복사점(적경 112°, 적위 +33°) 둘레 62° 안의 별만 추린다.
import json, math, sys
src, dst = sys.argv[1], sys.argv[2]
d = json.load(open(src, encoding='utf-8'))
D = math.pi / 180
def unit(ra, dec): return (math.cos(dec*D)*math.cos(ra*D), math.cos(dec*D)*math.sin(ra*D), math.sin(dec*D))
R = unit(112, 33)
out = []
for s in d['stars']:
    u = unit(s['ra'], s['dec'])
    sep = math.degrees(math.acos(max(-1, min(1, sum(a*b for a, b in zip(u, R))))))
    if sep <= 62:
        out.append({k: s[k] for k in ('hip', 'name', 'bayer', 'con', 'ra', 'dec', 'mag', 'ci')})
out.sort(key=lambda s: s['mag'])
gem = {s['bayer']: s for s in out if s['con'] == 'Gem' and s['bayer']}
print(len(out), 'stars; Gem bayer:', sorted(gem))
for b in ('Alp','Bet','Gam','Del','Eps','Zet','Eta','Mu','Xi','Kap','Lam','Iot','Tau','The','Ups','Nu'):
    s = gem.get(b); print(b, s and (s['hip'], s['name'], s['ra'], s['dec'], s['mag']))
json.dump({
  'source': 'HYG Database v4.1 (astronexus), CC BY-SA 4.0 — episodes/constellation-drift/stars.json(2026-12-03 추림, mag < 5.5)에서 복사점(적경 112°, 적위 +33°) 둘레 62° 안의 별만 다시 추렸다. 좌표는 J2000(도).',
  'fields': 'hip, name, bayer, con, ra(도), dec(도), mag(겉보기 등급), ci(색지수 B−V)',
  'count': len(out), 'stars': out}, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
