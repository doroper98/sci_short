# 97 양자 도약 — 장면 구현 설계서

제작 세션이 쓴 실행 계획입니다. 작업자 A·B 는 이 문서대로 장면만 구현합니다.
읽을 순서: 이 문서 → `kit.mjs`(그리기 부품) → `model.mjs`(물리·자리) → `plan.mjs`(시각) → `scenes.mjs`(조립·겹글) → `brief.md`(뜻과 출처).
본보기 코드는 `episodes/geminids/scenes_a.mjs`(95번, 같은 구조)입니다.

## 1. 이 편이 답하는 것

댓글의 물음: "전자 궤도가 없다면, 광자를 흡수해 다음 궤도로 점프했다가 방출하며 돌아오는 들뜸 현상도 없는 건가요?"
답: **사라진 것은 전자가 도는 길(궤도)이고, 정해진 에너지 값과 그 사이의 도약은 그대로다.**
화면의 뼈대는 하나입니다. 왼쪽의 원자 그림은 '궤도 + 알갱이'에서 '구름'으로 바뀌지만, 오른쪽의 **에너지 사다리는 처음부터 끝까지 그대로** 있습니다.

## 2. 파일과 맡은 범위

| 파일 | 쓰는 이 | 내용 |
|---|---|---|
| `model.mjs`, `kit.mjs`, `plan.mjs`, `scenes.mjs`, `make_sound.mjs`, `script.json`, `brief.md` | 제작 세션 | **작업자는 고치지 않습니다.** 모자란 것은 자기 파일에 두고 보고합니다. |
| `scenes_a.mjs` | 작업자 A | `export const scenesA = {hook, bohr, cloud, shapes}`, `export function titlesA(tl)` |
| `scenes_b.mjs` | 작업자 B | `export const scenesB = {absorb, emit, color, ending}`, `export function titlesB(tl)` |

- 장면 함수: `(stage, t, p, ctx) => void`. `t` = 영상 시각(초), `ctx.tl` = 타임라인. 시각은 `const P = plan(ctx.tl).<장면>` 에서만 읽습니다(숫자로 박지 않음).
- 머리글: `titlesX(tl)` 이 `{장면id: [[시각, 키커, 제목], …]}` 를 돌려줍니다. 첫 항목의 시각은 `-Infinity`. 글은 4절의 표 그대로.
- import: `import * as K from './kit.mjs'; import {plan, bohrElectron, CHIP, ZK, tubeScale} from './plan.mjs';` — `K.M` 이 model 입니다. `lit`·`smooth`·`clamp`·`lerp`·`easeInOut`·`rgba`·`mix`·`line`·`withAlpha` 는 kit 이 다시 내보냅니다. `easeOut`·`easeIn`·`bump` 이 필요하면 `'../../pipeline/render/index.mjs'` 에서 가져옵니다.

## 3. 반드시 지킬 것

1. **빛나는 것만 `K.lit(stage, c => …)` 안에서 `c` 로 그립니다**: 빛의 파동(`K.lightWave`), 방전관의 빛·스펙트럼 선·원자의 불빛(kit 이 안에서 처리). 전자 알갱이·구름·핵·궤도 선·사다리·글자는 lit 밖. lit 안에서 `Math.random()`·바깥 값 바꾸기 금지(두 번 불립니다).
2. **`Math.random()` 을 쓰지 않습니다.** 모든 그림은 `t` 의 순수 함수입니다(같은 t → 같은 그림). 필요한 난수는 `rand(i)`(index.mjs) 같은 씨앗 고정 값.
3. **전자 구름의 점은 움직이지 않습니다.** `K.drawCloud(stage, K.M.weights(c, ph12, ph23), a, o)` 만 씁니다. 점을 돌리거나 흔들지 않습니다 — '도는 길이 없다'가 이 편의 답입니다.
4. **자는 하나.** 원자 장면의 확대·이동 금지(예외: hook 의 처음과 ending 의 끝의 방전관 확대뿐). 핵은 `K.ATOM`(390, 790), 1 a0 = 22 px.
5. **글자**: 머리글(titles), 큰 숫자 하나(`K.bigNumber`), 칩(`K.chip`), 사다리·띠의 글(kit 이 그림), 아래에 적은 곁글뿐. 그 밖의 글자를 더하지 않습니다. 글자 크기 24 px 이상, 모든 글자는 y 280~1236 안.
6. **자리**: 그림과 글은 y 430~1236(머리글 띠 아래 ~ 자막 띠 위). x 940 오른쪽에는 중요한 것을 두지 않습니다. 사다리 판은 x 736~948(kit 고정).
7. **그리는 순서**(장면 함수 안): 구름·궤도·전자 → 빛의 파동(lit) → 핵 → 사다리(`K.ladder`, 파동 위를 덮음) → 스펙트럼 띠 → 큰 숫자·칩·곁글. 포스터·머리글·맺음·자막·진행 막대는 `scenes.mjs` 의 overlays 가 그리므로 장면에서 그리지 않습니다.
8. **장면 경계는 그대로 이어집니다**(페이드 없이 컷). 5절의 '끝 상태'와 다음 장면의 '처음 상태'가 같아야 합니다.
9. 2초 넘게 화면에서 아무것도 움직이지 않는 구간을 만들지 않습니다(설계가 그렇게 짜여 있습니다 — 빠뜨린 움직임이 없는지 확인).
10. 음악·효과음은 건드리지 않습니다(`sound.json` 은 `plan.mjs` 에서 생성).

## 4. 머리글(키커 / 제목)

| 장면 | 시각 | 키커 | 제목 |
|---|---|---|---|
| hook | -Infinity | `수소 방전관 속, 원자 하나` | `궤도가 없다면, 도약도 없는 걸까?`(= `K.POSTER.head`) |
| bohr | -Infinity | `1913년 · 보어의 그림` | `정해진 궤도, 그 사이의 도약` |
| bohr | `P.strip - 0.2` | `1913년 · 보어의 그림` | `수소의 빛을 계산으로 맞히다` |
| cloud | -Infinity | `1926년 · 슈뢰딩거의 방정식` | `도는 길 대신, 퍼진 구름` |
| cloud | `P.gone[0] - 0.3` | `설명 모형 · 전자 하나의 구름` | `길은 사라지고, 에너지 값은 남았다` |
| shapes | -Infinity | `설명 모형 · 전자 하나의 구름` | `머물 수 있는 모양은 정해져 있다` |
| shapes | `P.orbital - 0.25` | `궤도(orbit)에서 온 이름 · 1932년` | `오비탈` |
| absorb | -Infinity | `첫째와 둘째의 에너지 차이` | `꼭 맞는 빛이 들어오면` |
| absorb | `P.A[0] + 0.3` | `설명 모형 · 흡수하는 동안` | `빛의 진동에 맞춰 출렁인다` |
| absorb | `P.ghost[0] - 0.2` | `궤도를 건너뛴 것이 아니다` | `구름의 모양과 에너지가 바뀌었다` |
| absorb | `P.excited - 0.2` | `에너지가 높아진 상태` | `들뜬 상태` |
| emit | -Infinity | `들뜬 상태는 오래 머물지 못한다` | `빛을 내놓고 돌아온다` |
| emit | `P.gapAt - 0.2` | `에너지 차이가 빛의 색을 정한다` | `차이가 클수록 파장이 짧다` |
| color | -Infinity | `수소 · 셋째에서 둘째로` | `언제나 656 nm 붉은 빛` |
| color | `P.hLamp` | `원소마다 에너지 차이가 다르다` | `그래서 빛의 색도 다르다` |
| ending | -Infinity | `원소마다 에너지 차이가 다르다` | `그래서 빛의 색도 다르다` |

(ending 의 머리글은 맺음 글이 나타나며 사라집니다 — overlays 가 처리.)

## 5. 장면별 설계

표기: `fadeIn(t, t0, d)`·`fadeOut(t, t1, d)`·`win(t, t0, t1, d)` 는 kit 의 것. `bump(u)` = `u` 가 0..1 일 때 `sin(πu)`, 밖은 0.
구름의 상태는 `K.M.weights([c1, c2, c3], ph12, ph23)` — 1s·2p·3d 의 진폭. 위상을 주지 않으면 겹침 항 없이 섞입니다(모양을 넘겨 보일 때).
`K.M.mixAmp(q)` → `[아래 진폭, 위 진폭, 위 확률]`(q 0 → 1 에 아래에서 위로).

### A-1. hook (`P = plan(tl).hook`, 0 ~ 5.89초) — 결과 먼저

뜻: 켜진 수소 방전관(결과) → 관 속으로 들어가면 원자 낱낱의 불빛 → 원자 하나. 보어의 그림대로면 전자가 셋째 궤도에서 둘째로 건너뛰며 붉은 빛(656 nm)을 낸다 → 그런데 궤도가 없다면?
0초 프레임이 썸네일입니다: 켜진 관이 y 738~862 에 있고, 그 위(y 240~575)에 overlays 가 물음과 주제어를 그립니다. **0초부터 확대가 움직여야 합니다**(첫 순간 점검: 1초에 화면의 10%, 2초에 20% 이상이 0초와 달라야 함).

그리는 순서:
1. 방전관: `t < P.gas[1]` 이면 `K.tube(stage, tubeScale(t), 1, 1, 1 - smooth((t - P.gas[0]) / (P.gas[1] - P.gas[0])))`. 배율은 `exp(1.3·t)`(0초 1, 1초 3.7, 2초 13.5) — 관 속의 분홍빛이 화면을 채웁니다.
2. 원자들: `t` 가 `P.field` 안이면 `K.atomField(stage, t - P.field[0], fadeIn(t, P.field[0] + 0.1, 0.5) * fadeOut(t, P.field[1] - 0.4, 0.4), t)`.
3. 가운데 원자(`t >= P.atomIn[0]`): 크기 `k = easeOut((t - P.atomIn[0]) / (P.atomIn[1] - P.atomIn[0]))`. `c.save(); c.translate(ATOM.x, ATOM.y); c.scale(k, k); c.translate(-ATOM.x, -ATOM.y);` 안에서
   - 궤도 1·2·3: `K.bohrRing(c, n, ringA, dashed)`. `qa = smooth((t - P.ask) / P.askDur)`, `ringA = 1 - 0.7 * qa`, `dashed = qa > 0.5`.
   - 전자 알갱이: `const e = bohrElectron(plan(tl), t)`, 자리 `K.M.ringPos(e.n, e.ang)`, `K.electronBall(c, x, y, 1 - 0.5 * qa)`.
   - 건너뛰는 순간(`P.jump` ~ `+0.25`): 같은 각의 셋째 궤도 자리 → 둘째 궤도 자리를 잇는 한색 점선(굵기 3, `[6, 8]`), 투명도 `1 → 0`.
   - 핵: `K.nucleus(c)`.
   `c.restore()`.
4. 붉은 빛 묶음(`t >= P.jump`): `K.lit(stage, c => K.lightWave(c, {kind: 'red', t, t0: P.jump, env: K.envOut(t, P.redOut[0], P.redOut[1]), x0: ATOM.x, x1: 1080, phase0: Math.PI, amp: 34}))`.

끝 상태(5.89초): 궤도 셋이 점선·투명도 0.3, 전자 알갱이는 둘째 궤도에서 투명도 0.5 로 돌고 있음, 사다리 없음.

### A-2. bohr (`P = plan(tl).bohr`, 5.89 ~ 24.58초)

뜻: 보어의 그림 — 정해진 궤도(= 정해진 에너지 값)만 돌고, 그 사이를 건너뛰며 빛을 주고받는다. 이 그림은 수소의 빛(발머 선 4개)의 파장을 계산으로 맞혔다.

- 궤도: `qs = smooth((t - P.solid[0]) / 0.6)` 로 투명도 `0.3 → 1`, `qs < 0.5` 까지 점선. 강조: `P.pulse[n-1]` 에서 `P.pulseDur` 동안 `bump` 로 굵기 `2.5 → 6`(`K.bohrRing(c, n, a, dash, w)`). 같은 `bump` 값을 사다리의 `pulse[n-1]` 에 줍니다(궤도 n ↔ 에너지 값 n 이 같은 프레임에 강조).
- 전자 알갱이: `bohrElectron(plan(tl), t)` 그대로(건너뛰는 시각이 이미 들어 있음). 투명도 `0.5 → 1`(`qs`). 건너뛰는 순간마다(`P.hop1`, `P.up`, `P.down`) 0.25초 동안 점선 잇기(hook 과 같은 모양).
- 빛(모두 lit, `kind: 'uv'`, amp 30):
  - `P.out1`: `env: K.envOut(t, P.out1[0], P.out1[1])`, `t0: P.out1[0]`, `phase0: Math.PI`, `x0: ATOM.x, x1: 1080`. 묶음이 화면을 다 빠져나갈 때까지(창 끝 + 4.7초) 그립니다.
  - `P.uvIn`: `env: K.envIn(t, P.uvIn[0], P.uvIn[1])`, `t0: P.uvIn[0]`, `x0: 0, x1: ATOM.x`. 머리가 화면에 들어오는 `P.uvIn[0] - 2.6` 부터 그립니다.
  - `P.out2`: out1 과 같은 꼴.
- 사다리: `K.ladder(stage, {a: fadeIn(t, P.ladderIn[0], 0.6), pop, pulse, levels, arrows})`.
  - `pop`: 전자가 있는 궤도 n 의 값만 1(건너뛰면 그 프레임에 바뀜).
  - `levels`: `t >= P.strip` 이면 6, 아니면 3.
  - `arrows`: ① 건너뛸 때마다 0.9초 동안 그 방향 화살표(`q` 는 0.25초에 0 → 1, 끝 0.3초에 `a` 1 → 0). ② `P.calc[i]` 부터 n = 3, 4, 5, 6 → 2 화살표, `x = LAD.lx0 + 24 + 24 * i`, `q = clamp((t - P.calc[i]) / P.calcDur)`.
- 스펙트럼 띠(`t >= P.strip`): `a = fadeIn(t, P.stripIn[0], 0.4)`.
  - `K.stripRow(stage, 0, '수소', K.M.BALMER.map((b, i) => [b.nm, fadeIn(t, P.lines[i], 0.25)]), {a})`, `K.stripAxis(stage, a)`.
  - 계산값 세모: i 마다 `x = K.M.nmX(K.M.bohrNm(b.n))`, `q = easeOut((t - P.calc[i]) / P.calcDur)`, `K.calcMark(c, x, lerp(yTop - 70, yTop, q), fadeIn(t, P.calc[i], 0.15))`, `yTop = K.M.stripY(0) - 2`.
  - 곁글: `K.note(stage, '세모 = 계산한 자리 · 선 = 관측한 빛', 450, 1056, {alpha: fadeIn(t, P.calc[0] - 0.2, 0.3)})`.
- 핵은 궤도·전자 뒤, 사다리 전에.

끝 상태(24.58초): 궤도 셋 실선, 전자는 첫째 궤도, 사다리 `pop [1,0,0]`·levels 6·화살표 넷, 띠·세모·곁글이 보임.

### A-3. cloud (`P = plan(tl).cloud`, 24.58 ~ 39.59초)

뜻: 슈뢰딩거의 방정식이 그린 전자는 도는 알갱이가 아니라 퍼진 구름. 사라진 것은 길(궤도)이고 에너지 값(사다리)은 남았다.

- `so = fadeOut(t, P.stripOut[0], 0.4)`: 띠·눈금·세모·곁글·사다리의 n → 2 화살표(`a: so`)가 함께 사라집니다. `levels` 는 `so > 0.01` 일 때만 6.
- 퍼짐: `q = smooth((t - P.dissolve[0]) / (P.dissolve[1] - P.dissolve[0]))`.
  - 궤도: 투명도 `1 - 0.7 * q`, `q > 0.5` 부터 점선.
  - 전자 알갱이(첫째 궤도를 계속 돎): 투명도 `1 - smooth(q / 0.7)`.
  - 구름: `K.drawCloud(stage, K.M.weights([1, 0, 0]), smooth((q - 0.15) / 0.85))`.
- 궤도가 사라짐: n 번째 궤도는 `P.gone[n-1]` 에서 0.15초 동안 투명도 `0.3 → 0.75` 로 한 번 또렷해졌다가 `P.goneDur` 뒤 0. 그 뒤로는 그리지 않습니다.
- 사다리: `pop [1,0,0]`, `pulse[n-1] = bump((t - P.keep[n-1]) / P.keepDur)`.
- 핵은 늘 보입니다.

끝 상태(39.59초): 1s 구름 + 핵 + 사다리 `pop [1,0,0]`.

### A-4. shapes (`P = plan(tl).shapes`, 39.59 ~ 51.93초)

뜻: 구름은 정해진 몇 가지 모양으로만 머문다. 모양마다 에너지가 정해져 있다. 그 하나하나가 오비탈.

- 모양의 비율 `pop = [p1, p2, p3]`: 처음 `[1,0,0]`. `P.fades` 의 항목마다 `q = smooth((t - f.t) / f.dur)` 로 `pop[f.from-1] = 1 - q`, `pop[f.to-1] = q`(지난 항목은 q = 1 로 끝난 상태).
- 구름: `K.drawCloud(stage, K.M.weights(pop.map(Math.sqrt)))`(위상 생략 = 겹침 항 없음 — 실제 전이가 아니라 모양을 차례로 보이는 것).
- 사다리: 같은 `pop`, `pulse[n-1] = bump((t - e.t) / P.pulseDur)`(`P.pulse` 의 항목 `{t, n}`).
- 칩: `K.chip(stage, CHIP.show, 390, 1200, {alpha: win(t, P.fades[0].t - 0.3, P.t1 - 0.3, 0.3)})`.
- 핵.

끝 상태(51.93초): 1s 구름 + 핵 + 사다리 `pop [1,0,0]`.

### B-1. absorb (`P = plan(tl).absorb`, 51.93 ~ 73.97초) — 핵심 장면

뜻: 첫째와 둘째의 차이(10.2 eV)와 꼭 맞는 빛(자외선)이 들어오면, 구름이 빛의 진동에 맞춰 위아래로 출렁이며 1s 에서 2p 모양으로 바뀐다. 건너뛴 것이 아니라 모양과 에너지가 바뀐 것 = 들뜬 상태.

- 구름: `[A0, A1] = P.A`, `q = (t - A0) / (A1 - A0)`.
  - `t < A0`: `weights([1,0,0])`. `t > A1`: `weights([0,1,0])`.
  - 사이: `[lo, up, Pup] = K.M.mixAmp(q)`, `weights([lo, up, 0], 2 * Math.PI * K.M.FREQ.uv * (t - A0) + Math.PI / 2)`.
- 빛(lit): `P.first <= t <= A1` 에 `K.lightWave(c, {kind: 'uv', t, t0: A0, env: K.envIn(t, A0, A1), x0: 0, x1: ATOM.x, amp: 30})`. 빛은 핵에 닿으며 사라집니다(흡수).
- 핵.
- 사다리: `pop [1 - Pup, Pup, 0]`(창 밖은 0 또는 1).
  - `arrows: [{from: 1, to: 2, q}]`: `q = clamp((t - P.gap[0]) / (P.gap[1] - P.gap[0]))`. 단, `P.redraw` 창에서는 `q = clamp((t - P.redraw[0]) / (P.redraw[1] - P.redraw[0]))` 로 한 번 다시 그어집니다.
  - `gapText: {from: 1, to: 2, text: '10.2 eV', a: fadeIn(t, P.gapText, 0.3)}`.
  - `pulse[1] = max(bump((t - P.gainPulse) / 0.5), bump((t - P.excited) / 0.5))`.
- 옛 그림(흐리게, `P.ghost = [g0, g1, g2, g3]`): `gA = 0.42 * fadeIn(t, g0, 0.3) * fadeOut(t, g2, g3 - g2)`. 점선 궤도 1·2(`K.bohrRing(c, n, gA, true)`), 흐린 전자 알갱이(각 0.9 rad 고정, `t < g1` 은 첫째 궤도, 뒤는 둘째 궤도, 투명도 `min(1, gA * 1.4)`), g1 에서 0.25초 점선 잇기. 구름 위에 그립니다.
- 큰 숫자: `K.bigNumber(stage, '+10.2 eV', 390, 1140, {sub: '흡수한 빛의 에너지만큼', alpha: fadeIn(t, P.gain, 0.35) * fadeOut(t, P.t1 - 0.5, 0.4)})`.
- 칩: `K.chip(stage, CHIP.slow, 300, 462, {alpha: win(t, P.chip[0], P.chip[1], 0.3)})`.

끝 상태(73.97초): 2p 구름 + 핵 + 사다리 `pop [0,1,0]`·화살표 1 → 2·'10.2 eV'. 큰 숫자는 사라짐.

### B-2. emit (`P = plan(tl).emit`, 73.97 ~ 86.94초)

뜻: 수소의 이 들뜬 상태(2p)는 평균 1.6 ns 뒤 빛(자외선)을 내놓고 1s 로 돌아온다. 내놓는 빛의 에너지 = 두 값의 차이. 차이가 크면 파장이 짧고(자외선), 작으면 길다(붉은 빛).

- 구름: `[E0, E1] = P.E`, `q = (t - E0) / (E1 - E0)`. `t < E0`: `[0,1,0]`. `t > E1`: `[1,0,0]`. 사이: `[lo, up, Pup] = K.M.mixAmp(1 - q)`, `weights([lo, up, 0], 2 * Math.PI * K.M.FREQ.uv * (t - E0))`.
- 빛(lit): `E0 <= t <= E1 + 4.7` 에 `K.lightWave(c, {kind: 'uv', t, t0: E0, env: K.envOut(t, E0, E1), x0: ATOM.x, x1: 1080, phase0: Math.PI, amp: 30})`.
- 핵.
- 사다리: `pop [1 - Pup, Pup, 0]`(E0 전은 `[0,1,0]`, E1 뒤는 `[1,0,0]`).
  - `arrows`: ① 앞 장면의 `{from: 1, to: 2, q: 1, a: fadeOut(t, P.t0, 0.4)}` ② `{from: 2, to: 1, q: clamp(q)}`(E0 부터, 끝난 뒤 1 로 남음) ③ `{from: 3, to: 2, q: clamp((t - P.cmp[1]) / 0.5), x: LAD.ax + 34}`.
  - `gapText: {from: 1, to: 2, text: '10.2 eV'}`(늘 보임).
- 큰 숫자(머문 시간의 시계): 글 = `(1.6 * clamp((t - P.timer[0]) / (P.timer[1] - P.timer[0]))).toFixed(1) + ' ns'`, `K.bigNumber(stage, 글, 390, 1140, {sub: '들뜬 채로 머문 시간 · 평균 1.6 ns', alpha: fadeIn(t, P.timer[0], 0.3) * fadeOut(t, P.numOut, 0.4)})`.
- 칩: `K.chip(stage, CHIP.slow, 300, 462, {alpha: win(t, P.t0 + 0.3, E1 + 0.5, 0.3)})`.
- 견줌 두 줄(`P.cmp = [tA, tB]`, 장면 끝까지 보임):
  - 줄 A(`aA = fadeIn(t, tA, 0.4)`): 글 `K.uText(stage, '큰 차이 10.2 eV → 자외선(눈에 안 보임)', 70, 1062, {size: 26, weight: 700, color: K.PAL.ink, alpha: aA, ...K.so})`, 파동(lit) `K.lightWave(c, {kind: 'uv', t, t0: 0, env: 가장자리 30 px 에서 0 으로 줄어드는 1, x0: 70, x1: 690, y: 1098, amp: 15, w: 4, a: aA})`.
  - 줄 B(`aB = fadeIn(t, tB, 0.4)`): 글 `'작은 차이 1.89 eV → 붉은 빛'`, y 1150, 파동 `kind: 'red'`, y 1188.
  - 두 파동은 같은 빠르기로 오른쪽으로 흐릅니다(`K.lightWave` 가 `t` 로 위상을 굴림). 파장은 60 px 와 324 px — 실제 비율 그대로입니다.

끝 상태(86.94초): 1s 구름 + 핵 + 사다리 `pop [1,0,0]`·화살표 2 → 1 과 3 → 2·'10.2 eV', 견줌 두 줄.

### B-3. color (`P = plan(tl).color`, 86.94 ~ 102.95초)

뜻: 수소가 셋째에서 둘째로(3d → 2p) 내려올 때는 언제나 656 nm 붉은 빛. 네온사인의 주황, 나트륨등의 노랑도 원소마다 다른 에너지 차이가 만든 색.

- 준비(`P.setup`): `qs = smooth((t - P.setup[0]) / 0.8)`. 구름 `weights([Math.sqrt(1 - qs), 0, Math.sqrt(qs)])`, 사다리 `pop [1 - qs, 0, qs]`. 앞 장면의 견줌 두 줄·화살표 둘·'10.2 eV' 는 투명도 `1 - qs` 로 사라집니다.
- 방출(`[R0, R1] = P.R`, `q = (t - R0) / (R1 - R0)`): `t < R0`(준비 뒤) `[0,0,1]`. `t > R1`: `[0,1,0]`. 사이: `[lo, up, Pup] = K.M.mixAmp(1 - q)`, `weights([0, lo, up], Math.PI / 2, 2 * Math.PI * K.M.FREQ.red * (t - R0))`.
- 구름은 `K.drawCloud(stage, w, 1, {yMax: 1138})`(띠 위에서 끊음).
- 빛(lit): `R0 <= t <= R1 + 4.7` 에 `K.lightWave(c, {kind: 'red', t, t0: R0, env: K.envOut(t, R0, R1), x0: ATOM.x, x1: 1080, phase0: Math.PI, amp: 34})`.
- 핵.
- 사다리: 방출 중 `pop [0, 1 - Pup, Pup]`. `arrows: [{from: 3, to: 2, q: clamp(q)}]`(R0 부터), `gapText: {from: 3, to: 2, text: '1.89 eV', a: fadeIn(t, R0, 0.4)}`.
- 스펙트럼 띠(`aS = fadeIn(t, P.stripIn[0], 0.4)`), `K.stripAxis(stage, aS)`:
  - 줄 0 `'수소'`: 656.28 nm 선의 밝기 = `t < R0 ? 0 : 1 - Pup`(빛을 내놓은 만큼 켜짐, R1 뒤 1). `t >= P.hLamp` 부터 나머지 발머 선(486.13, 434.05, 410.17)이 `fadeIn(t, P.hLamp + 0.12 * k, 0.3)`, 등 `lamp: K.LAMP.h, lampA: fadeIn(t, P.hLamp, 0.4)`.
  - 줄 1 `'네온'`: `a: fadeIn(t, P.neon, 0.35)`, 선은 `K.M.NEON` — 밝기 `(0.5 + 0.5 * min(1, I / 300)) * fadeIn(t, P.neon + 0.15 + P.rowDur * (nm - 585) / 121, 0.2)`(왼쪽부터 차례로 켜짐), `lamp: K.LAMP.ne`.
  - 줄 2 `'나트륨'`: `a: fadeIn(t, P.sodium, 0.35)`, 선은 `K.M.SODIUM` — 밝기 `fadeIn(t, P.sodium + 0.2, 0.25)`, `lamp: K.LAMP.na`.
  - `P.each[k]` 에서 줄 k 의 선 굵기를 `4 + 3 * bump((t - P.each[k]) / P.eachDur)` 로 한 번 굵게(`[nm, 밝기, 굵기]`).
- 큰 숫자: `K.bigNumber(stage, '656 nm', 190, 590, {sub: '붉은 빛의 파장', color: mix(K.RED, '#FFFFFF', 0.25), alpha: fadeIn(t, P.num, 0.35) * fadeOut(t, P.numOut - 0.4, 0.4)})`.
- 칩: `K.chip(stage, CHIP.slow, 300, 462, {alpha: win(t, R0 - 0.6, R1 + 0.5, 0.3)})`.

끝 상태(102.95초): 2p 구름 + 핵 + 사다리 `pop [0,1,0]`·화살표 3 → 2·'1.89 eV', 띠 세 줄과 눈금.

### B-4. ending (`P = plan(tl).ending`, 102.95 ~ 109.97초)

뜻: 한 번 더 도약(2p → 1s) → 원자에서 물러나면 그 불빛들이 모여 켜진 방전관(hook 의 거꾸로). 맺음 글은 overlays 가 y 232~522 에 그립니다 — 장면은 y 540 아래만 씁니다.

- `so = fadeOut(t, P.stripOut[0], 0.5)`: 띠 세 줄·눈금, 사다리의 3 → 2 화살표와 '1.89 eV' 가 사라집니다.
- 방출(`[E0, E1] = P.E`): emit 과 같은 식(구름·빛·사다리 `pop`·화살표 2 → 1). 빛의 투명도에 `fadeOut(t, P.Z[0] - 0.2, 0.4)` 를 곱합니다.
- 물러남(`[Z0, Z1] = P.Z`, `u = t - Z0`):
  - 구름과 핵: `u < 0.7` 까지 `k = 1 - easeIn(u / 0.7)` 로 줄어듦(`ATOM` 을 중심으로 `c.scale(k, k)` — 이때만 예외로 구름을 줄입니다), 그 뒤 그리지 않음.
  - 사다리: `a = fadeOut(t, Z0 - 0.3, 0.4)`.
  - 원자들: `0 <= u <= 1.5` 에 `K.atomField(stage, 1.6 * (1 - u / 1.5), fadeIn(t, Z0 + 0.1, 0.4) * fadeOut(t, Z0 + 1.1, 0.4), t)`.
  - 방전관: `u >= 0.5` 부터 `K.tube(stage, Math.exp(ZK * Math.max(0, Z1 - t)), 1, 1, smooth((u - 0.5) / 0.75))`. `t >= Z1` 은 배율 1 로 끝까지 켜진 채(0초 프레임과 같은 그림).

## 6. 확인(작업자가 직접)

```bash
cd /home/user/sci_short
node episodes/quantum-jump/tools/dev.mjs --stills 0,0.5,1,2,2.6,3.2,4.5 --out outputs/quantum-jump/dev/<이름>   # 임의 시각의 정지화면 + contact-sheet.jpg + contact-sheet-hdr.jpg(빛 지도)
node episodes/quantum-jump/tools/dev.mjs --every 1 --from 52 --to 74 --out outputs/quantum-jump/dev/<이름>       # 구간을 1초 간격으로
node episodes/quantum-jump/tools/dev.mjs --from 57 --to 64 --out outputs/quantum-jump/dev/<이름>.mp4             # 짧은 클립(무음)
```

- 정지화면 묶음과 빛 지도 묶음을 **직접 열어 봅니다**(Read 도구). 볼 것: 글자 겹침·잘림, 사다리·띠·구름이 서로 가리는 곳, 빛 지도에 빛나야 할 것만 밝은가, 장면 경계 앞뒤 프레임이 이어지는가(경계 −0.03초와 +0.03초).
- 자기 장면의 사건 시각(`plan.mjs` 의 값)마다 한 장씩은 꼭 봅니다. 출렁임은 0.1초 간격 네댓 장으로 위아래가 바뀌는지 봅니다.
- 다른 작업자의 장면은 아직 없을 수 있습니다(바탕만 나옵니다). 자기 장면만 확인합니다.

## 7. 보고

끝나면 다음만 짧게 돌려줍니다: ① 만든 파일 ② 설계서와 다르게 한 곳과 까닭 ③ 직접 본 정지화면의 시각과 거기서 본 문제·고친 것 ④ 고치지 못한 것·kit/model/plan 에 바라는 것. 커밋·푸시는 하지 않습니다.

## 8. 만든 뒤 달라진 곳 (2026-12-09, 제작 세션이 정지화면을 보고 고침)

- **포스터는 한 줄 머리글로 이어지지 않습니다**(`kit.posterTitle`). hook 이 첫 문장 뒤 1초 만에 끝나 한 줄 머리글이 0.25초만 비쳤습니다. 4절 표의 hook 줄은 화면에 나오지 않습니다.
- **ending 에는 머리글이 없습니다**(`scenes.mjs` overlays). color 의 머리글이 장면 끝에 사라진 뒤 같은 글이 0.3초 다시 튀어나왔습니다. 4절 표의 ending 줄은 쓰이지 않습니다.
- **사다리 판은 거의 불투명합니다**(0.84 → 0.97). 판 뒤를 지나는 빛의 파동과 3d 구름의 점이 비쳤습니다. 나가는 빛은 판 뒤를 지나 화면 오른쪽 끝(x 948~1080)으로 나갑니다.
- **멈추는 구간 둘을 없앴습니다**(`plan.mjs`): cloud 의 `keep` 을 0.55초 간격·0.7초 길이로(s06 의 끝까지), shapes 의 첫 넘김을 s07 시작 +0.25초로, color 의 `each` 를 0.6초 간격·0.7초 길이로(s16 의 끝까지).
- hook 의 붉은 빛 묶음은 bohr 에서도 화면을 다 빠져나갈 때까지 이어 그립니다(작업자 A — 경계에서 끊기지 않게).
- absorb 의 옛 그림 속 전자 알갱이에 어두운 받침과 무광 테두리를 더했고, 건너뛰는 점선은 무광 선색입니다(작업자 B — 한색 구름 위에서 묻혔습니다).
- ending 에서 사다리 판의 위 끝(y 540 위)은 맺음 글이 나타나는 만큼 흐려집니다(작업자 B — '에너지' 글자가 끝 한 줄과 닿았습니다).
- 스펙트럼 띠의 줄은 아래에서 위로 쌓입니다(수소가 맨 아래, 그 위에 네온·나트륨).

- **전체 렌더를 프레임 단위로 재어 멈춘 곳을 더 고쳤습니다**(무대 영역 y 420~1236 에서 2초 넘게 바뀌지 않는 곳):
  - 사다리의 강조(`kit.ladder` 의 `pulse`)는 막대에도 보입니다. 막대가 선을 덮어, 전자가 머무는 값이 강조될 때 화면이 바뀌지 않았습니다(absorb 의 68~73초). 강조되는 동안 막대가 굵어지고 밝아집니다.
  - cloud 의 `dissolve` 를 2.1 → 2.6초로 늘렸습니다(s05 의 끝 "구름입니다"까지 구름이 피어납니다).
  - color 의 `each` 는 '선이 굵어짐'에서 **'그 줄의 선이 한 번 꺼졌다가 왼쪽부터 다시 켜짐'**으로 바꿨습니다(0.9초 간격·0.9초 길이, `scenes_b.colorStrips` 의 `re`). 끝에 세 줄이 함께 한 번 굵어집니다(`all`, 소리 `k_all`). 6절 표의 color 줄에서 `each` 의 뜻이 이렇게 달라졌습니다.
