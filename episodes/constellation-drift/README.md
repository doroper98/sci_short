# 에피소드 폴더 `constellation-drift` — 80번 별자리의 변화(고유 운동)

2026-12-03 사용자: "그리고 바로 현재 지금 우리가 보는 별자리가 수천 수만년 후애는 어떻게 변하는지, 그리고 왜 변하는지 편을 만들어." 화면의 별을 **실제 별 목록의 값으로 계산해** 그린 편입니다(HYG v4.1, 3차원 직선 운동).

| 파일 | 내용 |
|---|---|
| `brief.md` | 기획·사실과 출처·단순화·대본 검수 기록 |
| `PLAN.md` | 구현 계획서(하늘 창·시간 자·시대 색, `sky.mjs` 명세, 장면별 안무, 소리). 맨 끝 "sky.mjs 실제 API"가 코드와 맞는 쪽 |
| `script.json` | 20문장(Fable 검수 반영, F1 기준 667음절) |
| `stars.json` `DATA.md` | 5.5등보다 밝은 2,816개 + 바너드별(HYG Database v4.1, **CC BY-SA 4.0**), 출처·추린 기준·손본 값·한계 |
| `model.mjs` `model.test.mjs` | 별의 운동 모형: `load`, `at(star, years)`, `pm`, `moonTime`, `proj`(입체 투영), `poleAt`(세차). 시험 6개 |
| `sky.mjs` | 무대: 하늘 창 `WIN`, 카메라 `CAMS`, 시대 색 `tone(years)`, 별·선·잔상·자취·화살표, 시간 자와 큰 숫자 |
| `plan.mjs` | 같은 시계: 타임라인의 문장·낱말 시각 → 장면별 `years`·카메라·사건 시각, 소리 사건 |
| `scenes_a.mjs` | hook · origin · axis · future · close (하늘 창 장면) |
| `scenes_b.mjs` | depth(3차원으로 돌아 나가는 깊이) · motion(은하 도식 → 속도 나누기 → 가까울수록 → 보름달 자) |
| `scenes.mjs` `kit.mjs` | 장면 모음과 덧그림(포스터·머리글·띠·맺음), 공통 부품 |
| `make_sound.mjs` | `sound.json` 을 계획에서 써 넣는다(생성물) |
| `tools/` | `preview`(모형 미리 보기 PNG), `dev_clip`·`dev_b`(구간 클립·정지화면) |

```bash
node --test episodes/constellation-drift/model.test.mjs          # 모형 시험
episodes/constellation-drift/run.sh narrate                      # 음성(대본이 바뀌면)
node episodes/constellation-drift/make_sound.mjs                 # 타임라인이나 계획이 바뀌면 소리 표를 다시
SCISHORT_ROOT=$PWD node episodes/constellation-drift/tools/dev_clip.mjs --every 2   # 2초 간격 정지화면 묶음
SKIP_NARRATE=1 episodes/constellation-drift/run.sh stills render sfx mix finish hdr validate
```

- **같은 시계**: 화면의 별 자리, 시간 자의 표식, 큰 숫자, 하늘 창의 바탕색, 소리의 높이가 모두 `plan.state(P, t).years` 하나에서 나옵니다. 시각은 숫자로 박지 않고 낱말 시각(tts 표기 — 북두칠성은 "북두칠썽")에서 계산합니다. 낱말을 못 찾으면 경고를 한 번 남기고 문장 안 비율로 대신합니다.
- **시대 색**: 하늘 창의 바탕은 지금이 가장 어둡고 미래는 한색, 과거는 난색으로 조금 밝아집니다. '지금에서 얼마나 먼 때인가'를 나타내는 계기이며, 첫 순간 점검의 화면 변화도 이 색이 맡습니다.
- **빛**: `lit()` 안에서 그리는 것은 별과 자취의 머리뿐입니다. 선·이름표·시간 자·은하 도식·보름달 원반은 무광입니다.
- **별 자료를 바꾸면** `model.test.mjs` 와 `tools/preview.mjs` 로 북두칠성의 5만 년·10만 년 모습을 다시 확인합니다(손잡이 끝의 방향이 약 30°·64° 꺾임).
- 원본 CSV 와 미리 보기·정지화면은 `outputs/constellation-drift/` 에 있고 Git 에 넣지 않습니다.
