# 에피소드 폴더 `axial-precession` — 81번 세차운동(새로 제작 — 옛 07번)

2026-12-05 사용자(인스타 조회수가 낮았던 옛 일곱 편을 두고): "응 내가 말한애들은 새로 제작하고 인스타에 다시 올리도록 한다." 그 첫 편입니다. 옛 `episodes/precession/`(세차운동과 장동)은 고치지 않았고, 대본·장면·소리는 지금 규칙으로 새로 만들었습니다. 장동은 다루지 않습니다(줄기 하나). 화면의 별과 하늘의 북극은 **별 목록과 세차 모형의 계산값**입니다.

| 파일 | 내용 |
|---|---|
| `brief.md` | 기획·사실과 출처·단순화·대본 검수 기록·첫 순간 점검 결과 |
| `PLAN.md` | 구현 계획서(방향 부호, 카메라 검산값, 장면별 안무, 머리글, 소리). 코드와 다르면 코드가 맞는 쪽 |
| `script.json` | 18문장(Fable 검수 반영, F1 기준 642음절) |
| `stars.json` `model.mjs` `DATA.md` | 80번에서 그대로 복사: 5.5등보다 밝은 2,816개(HYG Database v4.1, **CC BY-SA 4.0**), 입체 투영 `proj`, 세차 `poleAt` |
| `prec.mjs` `prec.test.mjs` | 세차 수학: 극·춘분점·추분점의 자리, 하루 회전, 별과 극 사이의 각. 시험 18개(스피카 8.0° → 5.9°, 투반·폴라리스·직녀성의 시기, 방향 부호) |
| `sky.mjs` `figures.mjs` | 하늘 무대: 하늘 창 `WIN`, 카메라 `CAMS`, 시대 색 `tone`, 극 표식·세차의 길·하루 자취·황도·날짜 칸, 시간 자와 큰 숫자, 별자리 선 |
| `plan.mjs` | 같은 시계: 타임라인의 문장·낱말 시각 → 장면별 `years`·`hours`·카메라·사건 시각, 소리 사건 |
| `scenes_a.mjs` | hook · sky · origin · poles · zodiac · close (하늘 창 장면) |
| `earth.mjs` `land.json` | 지구 무대: 픽셀마다 광선으로 그리는 무광 지구(타원체)·팽이, 달, 태양(`lit`), 축 고리, 화살표, 계기. 육지 윤곽은 Natural Earth 1:110m(public domain) |
| `scenes_b.mjs` | earth(s07~s12: 원뿔 → 불룩함 → 세우려는 힘 → 옆으로 → 팽이 → 한 바퀴) · myth(s17) |
| `scenes.mjs` `kit.mjs` | 장면 모음과 덧그림(포스터·머리글·띠·맺음), 공통 부품 |
| `make_sound.mjs` | `sound.json` 을 계획에서 써 넣는다(생성물) |
| `tools/` | `dev_clip`(전체 장면의 구간 클립·임의 시각 정지화면) · `dev_b`(지구 무대만) |

```bash
node episodes/axial-precession/prec.test.mjs                     # 세차 수학 시험
episodes/axial-precession/run.sh narrate                         # 음성(대본이 바뀌면)
node episodes/axial-precession/make_sound.mjs                    # 타임라인이나 계획이 바뀌면 소리 표를 다시
SCISHORT_ROOT=$PWD node episodes/axial-precession/tools/dev_clip.mjs --stills 0,1,2,74.5,83   # 임의 시각 정지화면 + 빛 지도
SKIP_NARRATE=1 episodes/axial-precession/run.sh stills render sfx mix finish hdr validate
```

- **방향**(틀리면 과학이 틀린 영상이 됩니다 — `prec.test.mjs` 와 정지화면으로 확인):
  - 하늘 창: 북쪽 하늘의 하루 회전은 반시계, 하늘의 북극은 미래 쪽으로 반시계(지금 맨 위 → 직녀성은 아래쪽 왼편), 과거 쪽은 시계 방향(투반은 오른쪽). 기준점(추분점·춘분점)은 서쪽(화면 오른쪽)으로 밀립니다.
  - 지구 무대: X 오른쪽(달·태양), Z 위, Y 화면 안쪽. 짝힘은 북극을 왼쪽으로 세우려 하고, 축 끝은 보는 사람 쪽(고리의 아래 호)으로 갑니다 — 위에서 보아 시계 방향(자전과 반대). **팽이는 반대**로(위 호로) 돕니다.
- **같은 시계**: 별·극 표식·시간 자·큰 숫자·창의 바탕색·소리 높이가 `plan.state(P, t)` 의 `years`(J2000 에서 센 햇수)와 `hours`(하루 회전)에서 나옵니다. 시각은 낱말 시각(tts 표기 — 150 → 백오십, 실제 → 실쩨)에서 계산합니다.
- **시대 색**: 하늘 창의 바탕은 지금이 가장 어둡고 미래는 한색, 과거는 난색으로 조금 밝아집니다(80번과 같은 약속). 첫 순간 점검의 화면 변화도 이 색이 맡습니다.
- **빛**: `lit()` 안에서 그리는 것은 별과 태양뿐입니다. 지구·달·팽이·화살표·계기·창 바탕은 무광입니다.
- 정지화면과 개발 클립은 `outputs/axial-precession/` 에 있고 Git 에 넣지 않습니다.
