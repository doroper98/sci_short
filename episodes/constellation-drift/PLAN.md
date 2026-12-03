# 80 별자리는 수만 년 뒤 어떻게 변할까 — 구현 계획서 (제작 세션 → 구현 작업자)

사용자 주제(2026-12-03): "그리고 바로 현재 지금 우리가 보는 별자리가 수천 수만년 후애는 어떻게 변하는지, 그리고 왜 변하는지 편을 만들어."

읽을 순서: 이 문서 → `brief.md`(사실·단순화·첫 순간) → `script.json` → `outputs/constellation-drift/narration/timeline.json`(실제 문장·낱말 시각) → `model.mjs`·`DATA.md`(별 자료와 운동 모형 — 이미 있음, 고치지 않는다) → `skills/science-short/SKILL.md` 4~6단계 → `pipeline/render/README.md` → `docs/HDR.md` → 본보기 `episodes/brain-synapse/`(바로 앞 편: `kit.mjs` 의 포스터·머리글·띠·맺음·이름표, `scenes.mjs` 의 overlays, `plan.mjs` 의 '같은 시계', `make_sound.mjs`, `tools/dev_clip.mjs`).

## 0. 한눈에

- 줄기 하나(s07 = s20): **"별자리는 서로 다른 거리에서 제각기 움직이는 별들을, 지금 지구에서 본 모습입니다."**
- 무대 하나: **하늘 창**(밤하늘의 한 조각) + 그 아래 **시간 자**(−10만 년 … 지금 … +10만 년). 별의 자리는 모두 `model.at(star, years)` 에서 나온다 — 손으로 옮긴 별은 없다.
- 같은 시계: 장면마다 영상 시각 t → `years`(지금에서 몇 년)를 `plan.mjs` 가 정하고, 하늘·시간 자·큰 숫자·창의 바탕색·소리가 모두 그 값을 읽는다.
- 색의 역할(끝까지 고정): **난색 = 주인공과 '함께 가는 무리'**(북두칠성의 지금 선, 무리 다섯 별의 화살표·자취, 과거 쪽 시대 색). **한색 = 견주는 것**(무리가 아닌 두 별의 화살표·자취, 지금 모양의 점선 잔상, 미래 쪽 시대 색).
- 빛나는 것(`lit()`): 별(밝은 심 + 색)과 자취의 머리뿐. 선·화살표·이름표·자·창 바탕·달 원반은 무광.
- 글자: 머리글, 큰 숫자 하나(해), 계기 눈금, 이름표는 한 화면에 셋까지(28 px 이상, 낱말이 말해질 때).

## 1. 파일과 담당

```text
episodes/constellation-drift/
  stars.json  model.mjs  model.test.mjs  DATA.md  tools/preview.mjs    (있음 — 고치지 않는다)
  kit.mjs        episodes/brain-synapse/kit.mjs 를 복사해 POSTER·CLOSING 만 이 편의 글로 바꾼다(나머지 API 그대로)
  sky.mjs        하늘 무대: 창, 별, 선, 잔상, 자취, 화살표, 시간 자, 큰 숫자, 시대 색                      [작업자 A]
  plan.mjs       같은 시계: plan(tl) → 장면별 years(t)·카메라·사건, sounds(P)                              [작업자 A]
  scenes_a.mjs   hook, origin, axis, future, close                                                       [작업자 A]
  scenes_b.mjs   depth, motion                                                                           [작업자 B]
  scenes.mjs     둘을 모아 theme·look·scenes·overlays·captionLayout·events 를 내보낸다                     [작업자 A]
  make_sound.mjs plan.sounds() + scenes_b 의 soundsB(tl) → sound.json(생성물)                             [작업자 A]
  tools/dev_clip.mjs   episodes/brain-synapse/tools/dev_clip.mjs 를 본뜬 구간 클립·정지화면 도구            [작업자 A]
```

- `scenes.mjs` 는 `scenes_b.mjs` 를 동적 import 한다(아직 없으면 그 장면은 바탕만). `scenes_b.mjs` 는 `scenesB = {depth, motion}`, `titlesB(tl)`, `soundsB(tl)` 를 내보낸다. `scenes_a.mjs` 는 `scenesA`, `titlesA(tl)`.
- `render.mjs`·`run.sh` 는 틀 그대로 쓴다(장면이 동기 함수면 고칠 것이 없다).

## 2. 화면 틀과 하늘 창

- 머리글: 키커 y 146, 제목 y 228(`kit.head`·`headList`). 자막은 1260~1400 — **그림·계기·이름표는 y 1240 위**.
- **하늘 창** `WIN = {x: 40, y: 290, w: 1000, h: 770, r: 28}`(둥근 사각형, 안쪽으로 자름). 창 안에만 별을 그린다.
- **시간 자**: 가로선 x 130~950, y 1168. 눈금 다섯(−10만 년, −5만 년, 지금, +5만 년, +10만 년 — 글자 24 px, y 1206). 표식(위로 향한 작은 세모 + 세로선)이 `years` 를 따라 움직인다. 지금에서 표식까지 선을 시대 색으로 칠한다.
- **큰 숫자**(지금 몇 년인가): 시간 자 위 가운데 y 1112, display 54 px — `지금` / `5만 년 뒤` / `10만 년 전` / `2천 년 전` / `1만 2천 년 뒤`(천 단위에서 반올림해 한국어 수로. 달리는 동안은 `+37,000년` 꼴의 숫자).
- **시대 색(창의 바탕색 = 시간 자의 둘째 눈금)**: `tone(years)` — 지금 `#15161B`, 미래 끝(+10만 년) `#2A3B52`, 과거 끝(−10만 년) `#4A3A2E`. 사이는 `k = smooth(|years| / 70000)` 로 섞는다(회색조 밝기가 지금 ≈ 23 → 끝 ≈ 55 로 오르게 — 값은 정지화면을 보고 ±10% 안에서 고쳐도 된다. 조건: 5만 년에서 지금보다 회색조로 18/255 이상 밝을 것, 별과 글자가 여전히 또렷할 것). 창의 가장자리 2 px 테두리는 `PAL.border`.
- film 바탕의 밝은 곳: `export const look = {background: {cx: 0.5, cy: 0.36}}`.

## 3. `sky.mjs` — 내보낼 것(작업자 B 도 쓴다)

```js
export const WIN, GAUGE;                                   // 2절의 자리
export const DATA;                                         // model.load(stars.json) 한 번
export const CAMS = { dipper, dipperWide, arc, polar, orion };   // {center:{ra,dec}, scale(px/rad), cx, cy, rotate}
export function camMix(a, b, k);                           // 두 카메라 사이(중심은 구면 위에서, scale 은 로그)
export function tone(years);                               // 시대 색(문자열)
export function skyWindow(stage, years, {alpha} = {});     // 창 바탕(시대 색) + 테두리, 창으로 자르기 시작(ctx.save + clip) — 끝에 endWindow(stage)
export function endWindow(stage);
export function starXY(star, years, cam);                  // → {x, y, front, mag}
export function drawStars(stage, years, cam, {minMag = 5.5, boost = [hip…], dim = 1} = {});   // 배경 별 전부(lit) — 크기 = 등급, 색 = 색지수
export function drawStar(stage, x, y, mag, {ci, scale = 1, alpha = 1} = {});                  // 별 하나(lit, 밝은 심 + 색)
export function figure(stage, key, years, cam, {color, width = 3, alpha = 1, dash = null} = {});   // featured[key] 의 선(무광)
export function ghost(stage, key, cam, {alpha = 0.5} = {});          // '지금'의 선을 한색 점선으로(잔상)
export function trails(stage, hips, y0, y1, cam, {colorOf, width = 3, alpha = 0.8} = {});   // y0 → y1 해 사이의 자취(2천 년 간격으로 꺾은선, 머리만 lit)
export function arrows(stage, hips, years, cam, {span = 30000, colorOf, alpha = 1} = {});   // 앞으로 span 해 동안 갈 길을 화살표로(무광)
export function timeGauge(stage, years, {alpha = 1, range = 100000} = {});                  // 시간 자 + 표식
export function yearReadout(stage, years, {alpha = 1, running = false} = {});               // 큰 숫자
export function fmtYears(years, running);                  // '5만 년 뒤' 같은 글
export const GROUP = { five: [hip×5], two: [hip×2] };      // 북두칠성: 무리 다섯(메라크·페크다·메그레즈·알리오트·미자르), 무리 아닌 둘(두베·알카이드)
```

- 별 크기: `r = clamp(7.4 − 1.3·mag, 1.2, 9)` px(카메라 scale 이 기준(1,400 px/rad)보다 크면 `sqrt` 로 조금 키운다). 색: 색지수 −0.2 → `#CFE0FF`, 0.6 → `#FFF4E6`, 1.6 → `#FFC98A` 사이. `lit()` 안에서 색 원 + 안쪽 절반에 흰 심. **큰 후광을 그리지 않는다**(번짐은 질감 층). 거리 없는 별은 그대로 둔다.
- 투영: `model.proj`(입체 투영, 북쪽 위·동쪽 왼쪽). 기준 카메라 `dipper`: center (ra 186°, dec 56.5°), scale 1,420 px/rad(북두칠성이 약 640 px), (cx, cy) = (540, 700). `dipperWide`·`arc`(북두칠성과 아르크투루스가 함께 — center (200°, 40°), scale 약 900), `polar`(황도의 극 (270°, 66.56°) 중심, scale 약 760, 북두칠성이 창 안 아래쪽에 오게 rotate), `orion`(center (83.8°, −1°), scale 약 1,500)은 정지화면을 보고 맞춘다.
- 창 밖으로 나간 별·선은 창으로 잘린다.

## 4. 장면(문장 번호는 `script.json`, 시각은 타임라인의 문장·낱말에서 — 낱말은 `tts` 표기로 찾는다)

### hook — s01 (작업자 A)

| 구간 | years | 화면 |
|---|---|---|
| 0 ~ 2.0초 | 0 → +100,000(easeInOut) | **결과 먼저**: 일곱 별이 미끄러지고(자취: 무리 다섯 난색, 둘 한색) 선이 일그러진다. 지금의 선은 점선 잔상. 창이 미래 색으로 밝아지고 시간 자의 표식과 큰 숫자가 달린다 |
| 2.0 ~ 2.4 | +100,000 | 잠깐 멈춤(일그러진 모양을 본다) |
| 2.4 ~ 3.6 | → 0 | 지금으로 되감기(자취가 걷힘) |
| 3.6 ~ 문장 끝 | 0 | 카메라가 `dipper` scale × 1.0 → 1.12 로 천천히 다가간다(2초 넘게 멈춘 화면을 두지 않는다) |

- 0초 프레임 = 포스터: `kit.posterTitle`(흰 물음 "10만 년 뒤에도 / 국자 모양일까?", 큰 주제어 "별자리"). 0초에 창·북두칠성·시간 자("지금")가 이미 다 보인다. 자막·작은 이름표 없음. 첫 문장이 끝난 뒤 `MORPH` 구간에 머리글로.
- 포스터 글이 창의 위쪽을 덮으므로 hook 의 카메라는 북두칠성을 (540, 780)쯤에 둔다.
- **첫 순간 점검**: `python3 -m pipeline.first_moment <mp4>` — 1.0초에 화면의 10% 이상, 2.0초에 20% 이상이 0초와 달라져야 한다(회색조 16/255 넘게). 창의 시대 색(5만 년에서 +18 이상)이 넓이를 맡고, 별·자취·선·큰 숫자가 그 위에서 움직인다. dev 클립(0~4초)으로 먼저 잰다. 첫 소리는 0.3초 안(시간이 달리는 음).

### origin — s02~s04 (A)

| 문장 | years · 카메라 | 화면 |
|---|---|---|
| s02 | `dipper` → `arc`(북두칠성과 아르크투루스가 함께 보이게 물러남). years 0 → −2,000 → 0 을 두 번 오간다 | 2천 년 전의 모양(난색 옅은 선)과 지금의 선이 **거의 겹친다**. 시간 자의 표식은 '지금'에서 눈곱만큼(2%)만 움직인다 — 그 작음이 곧 내용. 큰 숫자 "2천 년 전" ↔ "지금" |
| s03 | `arc`. 낱말 '핼리는' 에 아르크투루스에 추적 고리 | 아르크투루스 옆에 **돋보기 원**(지름 300 px, 6배 확대): 약 1,850년 전의 자리(점선 원)에서 지금 자리까지의 자취 + 같은 축척의 **보름달 지름 자**(31.1′). 이름표 "아르크투루스", 작은 글 "약 1,850년에 70′ — 보름달 지름의 두 배 남짓"(모형값), 이름표 "핼리 · 18세기 초" |
| s04 | 같은 화면 | 아르크투루스에서 앞으로 갈 방향의 화살표가 자란다. 낱말 '고유' 에 이름표 "고유 운동", 그 아래 작은 글 "proper motion — proprius(제 것)" |

### depth — s05~s07 (작업자 B)

- 3차원 무대: 지구(태양)가 원점, 일곱 별의 실제 자리(`star.r0`, pc → 광년). `pipeline/render/globe.mjs` 의 `lookCam` 또는 `draw.mjs` 의 `project` 를 쓴다.
- s05: 지구에서 본 모습(= 하늘 창의 `dipper` 와 같은 구도)에서 시작해, 카메라가 **옆으로 돌아 나간다**(문장 동안 0 → 약 78°). 지구는 아래 가운데(540, 1010 쯤), 시선은 위로. 별마다 지구에서 뻗은 가는 시선(무광).
- s06: 옆에서 본 모습에 **거리 자**(0·40·80·120광년 눈금, 지구 → 무리 중심 방향)와 별마다 거리 숫자는 넣지 않고 두 개만: 이름표 "메라크 · 80광년"(가장 가까움), "두베 · 123광년"(가장 멂). 무리 다섯(80~86광년)은 난색 옅은 고리로 묶고, 두베·알카이드(104광년)는 한색 점.
- s07(핵심 명제): 카메라가 지구 자리로 **되돌아와** 일곱 별이 다시 국자로 겹친다(선이 다시 이어짐). 이름표 "지금 지구에서 본 모습".
- 이 장면에는 하늘 창이 없다(3차원 공간). 별은 `sky.drawStar` 로 그려 같은 모습으로. 시간 자는 '지금'에 고정해 둔다(`sky.timeGauge(stage, 0)`).

### motion — s08~s12 (B)

| 문장 | 화면(움직이는 것 → 바뀌는 것) |
|---|---|
| s08 | 위에서 본 은하 도식(무광 원반 + 팔 두셋의 옅은 띠, 중심은 밝은 무광 덩어리 — lit 아님). 태양 둘레의 별 무리(점 20개쯤)가 중심 둘레를 함께 돈다(실제 방향 감각만, 도식). 큰 숫자 "초속 약 230 km"(태양), 이름표 "은하의 중심", "태양" |
| s09 | 그 무리로 다가가면(확대 — 연결 고리 표시) 점마다 속도 화살표가 **거의 나란하지만 조금씩 다르다**. 공통 몫을 빼면(화살표들이 한꺼번에 줄어듦) 서로에 대한 작은 화살표만 남는다. 큰 숫자 "서로에 대해 초속 수십 km"(우리 자료: 이웃 별 중앙값 31.5 km/s — 이름표로) |
| s10 | 지구와 별 하나의 옆모습: 별의 속도 화살표를 **시선 방향 몫**(점선, 무채색)과 **옆 방향 몫**(난색 실선)으로 가른다. 지구에서 보면(오른쪽의 작은 하늘 원) 옆 방향 몫만 자리의 변화로 나타난다. 이름표 "옆으로 가는 몫 = 하늘에서 보이는 움직임" |
| s11 | 같은 옆모습에 별 둘: 가까운 별(20광년)과 먼 별(100광년)이 **같은 옆 빠르기**로 같은 시간 움직인다. 지구에서 본 각(부채꼴)이 가까운 쪽이 다섯 배. 계기: 두 각의 막대(같은 자) |
| s12 | **보름달 자**: 무광 원반(겉보기 지름 31.1′ 을 화면 지름 420 px 로) 위를 바너드별(작은 lit 점)이 한쪽 가장자리에서 반대쪽까지 건넌다. 해 계수기 0 → 180년(모형 `moonTime`). 이름표 "바너드별 · 하늘에서 가장 빨리 움직이는 별", 작은 글 "밝은 별의 보통 빠르기로는 약 4만 년"(목록 중앙값 0.046″/yr) |

- s08~s11 의 그림은 **도식**이다(머리글 키커에 "도식"). s12 의 값과 s09 의 "31.5"는 모형·자료 값이다.
- 2초 넘게 멈춘 화면 금지: 은하의 별 무리는 계속 돌고, 화살표는 문장에 맞춰 자란다.

### axis — s13~s14 (A)

- `dipper` → `polar`. 창 안: 북쪽 하늘(북두칠성, 북극성, 직녀성, 그 사이의 별들). **천구의 북극**(작은 십자 + 이름표 "하늘의 북극")이 `model.poleAt(years)` 을 따라 원호(황도의 극 둘레의 원 — 옅은 무광 점선)를 타고 움직인다. years 0 → +12,000(s14 의 낱말 '천천히' 에 출발, '직녀성이' 에 도착).
- 별들은 `model.at(star, years)` 그대로(1만 2천 년으로는 거의 안 움직임 — **북두칠성의 모양이 그대로인 것이 보여야 한다**). 창의 색은 `tone(12000)`(조금만).
- 이름표: "북극성"(지금 극 옆), "직녀성". 큰 숫자 "1만 2천 년 뒤". 시간 자의 표식은 12% 자리까지.
- s13 동안에는 years 0 에서 북두칠성의 지금 선과 "2천 년 전"·"2천 년 뒤"의 선을 겹쳐 '수천 년에는 모양이 그대로'를 한 번 더 보이고 물러난다.

### future — s15~s19 (A)

| 문장 | years · 카메라 | 화면 |
|---|---|---|
| s15 | `dipper`, 0 | 시간 자가 강조되고 일곱 별에 `arrows`(앞으로 3만 년의 길): 무리 다섯은 난색으로 나란히 왼쪽(동쪽), 두베·알카이드는 한색으로 반대쪽 |
| s16 | 0 → +20,000 | 낱말 '다섯' 에 무리 다섯에 난색 고리와 이름표 "함께 가는 다섯", 낱말 '양' 에 두 별에 한색 고리와 이름표 "두베", "알카이드". 별이 움직이기 시작(자취) |
| s17 | +20,000 → +50,000('오만' 에 도착, 0.8초 멈춤) → +100,000('십만' 에 도착) | 지금의 선은 점선 잔상. 5만 년에서 손잡이 끝이 꺾인 각을 작은 각도 표식으로("손잡이 끝 약 30° 꺾임" — 모형값: 미자르 → 알카이드의 방향 변화). 큰 숫자 "5만 년 뒤" → "10만 년 뒤" |
| s18 | 창이 `orion` 으로 넘어간다(0.5초 겹쳐 넘김). years: +100,000 그대로에서 0 ↔ +100,000 을 한 번 오간다 | 오리온자리의 선은 거의 그대로(잔상과 겹침). 이름표 "오리온자리 · 별들이 250광년보다 멀다", 큰 숫자 그대로 |
| s19 | `dipper`, 0 → −100,000 | 창이 과거 색으로. 손잡이가 곧게 뻗고 그릇이 깊은 옛 모양. 큰 숫자 "10만 년 전" |

### close — s20 (A)

- `dipper`, −100,000 → 0 으로 돌아오며(문장 앞 2초) 선이 지금의 국자로 맞춰진다. 이어 years 가 0 → +100,000 으로 아주 천천히 다시 흐르기 시작한다(끝까지 약 +15,000).
- `kit.closing()`(핵심 명제 두 줄 + "다음 원리도 이어서 — 과학쑛츠"), 진행 막대.

## 5. 머리글(키커 / 제목) — 장면 모음의 overlays 가 `kit.headList` 로 그린다

| 장면 | 키커 | 제목(문장마다 바뀜) |
|---|---|---|
| hook(포스터 뒤) | 실제 별의 자리와 움직임으로 계산 | 10만 년 뒤에도 국자 모양일까? |
| origin | 옛 기록과 견주면 | 2천 년으로는 거의 그대로 → 그런데 움직인 별이 있다 → 고유 운동 |
| depth | 옆에서 보면 | 별들은 한곳에 있지 않다 → 80광년에서 120광년까지 → 지금 지구에서 본 모습 |
| motion | 왜 움직여 보일까 · 도식 | 별들은 은하를 돈다 → 서로 조금씩 어긋난다 → 옆으로 가는 몫만 보인다 → 가까울수록 많이 → 그래도 아주 느리다 |
| axis | 수천 년 사이에는 | 모양이 아니라 방향이 바뀐다 → 자전축이 팽이처럼 돈다 |
| future | 수만 년이 지나면 | 다섯은 함께, 둘은 반대로 → 5만 년 뒤, 10만 년 뒤 → 먼 별자리는 그대로 → 10만 년 전의 북두칠성 |
| close | — | — |

## 6. 소리(`make_sound.mjs`, 기본음 700 Hz 아래, 음악 없음)

- 시간이 달릴 때: `chirp` — 높이가 `|years|` 를 따라간다(지금 160 Hz → 10만 년 420 Hz), 크기는 달리는 빠르기에 비례. 1만 년 눈금을 지날 때마다 낮은 `tick`.
- 멈춤(5만 년·10만 년 도착)·되감기 끝: 짧은 `tone`. 이름표·고리가 나타날 때: 아주 작은 `tick`.
- depth 의 카메라 회전: 낮은 `whoosh` 하나. motion: 화살표가 자랄 때 `tick`, 바너드별이 달 원반을 건너는 동안 해 계수기에 맞춘 `tick` 무리(10년마다), 도착에 `tone`.
- 핵심 비교(s17 의 5만 년 멈춤, s18 의 오리온)에서는 다른 소리를 비운다.

## 7. 확인(직접 보고 고치기)

- `tools/dev_clip.mjs --every 2` 로 2초 간격 정지화면 묶음과 빛 지도 묶음을 만들어 **Read 로 직접 열어** 본다: 한글 깨짐·겹침·잘림, 자막(1260~1400)과의 겹침, 이름표가 맞는 별을 가리키는가, 2초 넘게 멈춘 구간, 휴대전화 크기에서 별과 선이 보이는가(가로 360 px 로 줄여 봄), 빛 지도에 별만 밝은가.
- 0~4초 dev 클립으로 첫 순간을 잰다. 5만 년·10만 년의 모양이 `outputs/constellation-drift/preview/big-dipper.png` 와 같은지 견준다.
- 하지 말 것: `model.mjs`·`stars.json`·`script.json`·`brief.md` 수정, 음성 재합성, `pipeline/`·다른 `episodes/` 수정, `finals/` 작성, 전체 완성 렌더(`run.sh render` 이후), `git commit`·`push`.

## sky.mjs 실제 API (작업자 A, 2026-12-03 — 3절의 시그니처는 그대로, 아래는 더한 것·바뀐 값)

- 3절의 이름과 인자 순서는 모두 그대로다. 옵션 객체에 더한 것만 있다(기본값이 3절과 같아 B 가 바꿀 것은 없음).
- `CAMS` 실제 값: `dipper` (186°, 56.5°) 1,420 px/rad (540, 700) · **`dipperLow`**(더함: 같은 카메라를 cy 790 — 포스터·맺음 글이 창 위쪽을 덮을 때, hook·close) · `dipperWide` 1,000 · `arc` (199°, 40.5°) 680 (560, 660) · `polar` 황도의 극, 560 (500, 600), rotate −90(북두칠성 아래, 직녀성 왼쪽) · `orion` (83.8°, −1°) 1,500 (540, 690).
- 더한 내보내기: `FEAT`(featured 별자리 id → 객체), `HIP`(dubhe·merak·phecda·megrez·alioth·mizar·alkaid·arcturus·polaris·vega·betelgeuse·rigel·barnard), `DIPPER`(일곱 hip), `inFive(hip)`, `groupColor(hip)`(다섯 = PAL.warm, 둘 = PAL.cool), `camZoom(cam, z)`, `skyXY(unit, cam)`(하늘 방향 → 화면, 별이 아닌 점 — 하늘의 북극 등), `starColor(ci)`, `starRadius(mag, scale)`, `ringAt(stage, hip, years, cam, {r, color, width, alpha, dash})`, `handleAngle(years, cam)`, `gaugeX(years)`, `winPath(ctx)`.
- 옵션에 더한 것: `drawStar(…, {color})`(색지수 대신 색), `drawStars(…, {only, skip, alpha})`, `figure(…, {gap = 7})`(별 둘레를 비우는 px), `ghost(…, {years = 0, color, width})`, `arrows(…, {grow = 1, width = 4, start = 9})`, `timeGauge(…, {emph = 0})`, `yearReadout(…, {text})`(글을 직접 줄 때).
- `drawStar` 는 창 밖에서도 그린다(depth 장면용, `lit` 안에서 자르지 않음). `drawStars`·`trails` 는 `lit` 안에서 창으로 다시 자른다.
- `drawStars` 의 `boost` 별은 반지름 ×1.3 + 1 px(휴대전화 크기에서 북두칠성이 읽히게).
- 시대 색 `tone(years)`: 지금 `#15161B`, +10만 년 `#2A3B52`, −10만 년 `#4A3A2E`, `k = smooth(|years| / 70000)` — 3절 값 그대로. hook 0~4초 클립에서 첫 순간 1.0초 29.8%, 2.0초 30.3%(문턱 10%·20%)라 밝기 차를 키우지 않았다.
- 같은 시계는 `plan.mjs`(작업자 A 장면만): `state(P, t, id)` → `{years, speed, running, cam, view}`, 사건 시각 `P.scenes[id].ev`. B 의 장면은 이것을 쓰지 않아도 된다(시간 자는 `sky.timeGauge(stage, 0)`).
