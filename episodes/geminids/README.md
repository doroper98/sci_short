# 에피소드 폴더 `geminids` — 95 쌍둥이자리 유성우

2026-12-09 사용자: "이 영상 분석해서 주제에 넣어." → "영상을 먼저 만들고, 13일 아침에 올리는걸로 하자".
참고 영상은 `references/videos/19-geminids-reel.mp4`(분석: `docs/REFERENCE_ANALYSIS.md` 19번)입니다.
화면의 궤도·하늘·별은 **모형으로 계산해** 그렸습니다(`model.mjs`, 시험 `model.test.mjs`).

완성본은 [`finals/95-geminids/`](../../finals/95-geminids/)에 있습니다. 공개일은 `config/daily.json` 의 `publish_date_kst` 로 2026-12-13 에 묶여 있습니다.

## 파일

| 파일 | 내용 |
|---|---|
| `brief.md` | 기획, 사실과 출처, 단순화, 대본 검수·음성·점검 기록 |
| `script.json` | 대본 24문장(표시 `text` / 발음 `tts`), 장면 id, 쉼 |
| `PLAN.md` | 구현 계획서 — 무대 셋, 장면별 사슬·시각·자리. 계획과 달라진 곳은 맨 끝 절 |
| `model.mjs` `model.test.mjs` | 파에톤·지구·수성·화성의 궤도, 만나는 자리, 한 시간 수의 곡선, 서울의 하늘(복사점 고도·달), 대기 진입 모형 |
| `stars.json` `tools/make_stars.py` | 복사점 둘레 62° 안의 별 775개(HYG Database v4.1, **CC BY-SA 4.0**)와 그것을 추린 스크립트 |
| `kit.mjs` | 공통 부품 — 색, 머리글·포스터·맺음, 별·별똥별·태양·지구·먼지, 칩·이름표·큰 숫자 |
| `sky.mjs` `scenes_a.mjs` | 무대 1 땅에서 본 하늘 — hook · name · radiant · year |
| `orbit.mjs` `scenes_b.mjs` | 무대 2 위에서 본 궤도 — history · essence · path · cross · close |
| `air.mjs` `scenes_c.mjs` | 무대 3 공기 단면 — entry · sparse, 그리고 parent(혜성과 돌덩이, 가설의 모형) |
| `plan.mjs` | 사건 시각(음성의 낱말 시각에서 계산)과 하늘 장면의 소리 사건 |
| `scenes.mjs` | 세 묶음을 모아 장면·머리글·덧그림을 내보낸다(`theme = 'film'`, 밝은 곳의 자리 `look`) |
| `make_sound.mjs` → `sound.json` | 화면과 같은 시계로 소리 사건을 만든다. **`sound.json` 은 손으로 고치지 않는다** |
| `tools/dev_clip.mjs` `dev_b.mjs` `dev_c.mjs` | 장면별 정지화면·짧은 조각(작업용) |
| `tools/proto_hook.mjs` | 첫 2초 시안(지평선이 내려가는 구도를 정한 시험) |
| `render.mjs` `run.sh` | 틀 그대로 |

## 실행

```bash
export PATH="$HOME/.venv-scishort-render/bin:$PATH"
node --test episodes/geminids/model.test.mjs
node episodes/geminids/make_sound.mjs                    # sound.json 다시 만들기(장면 시각을 바꿨을 때)
episodes/geminids/run.sh                                 # narrate → stills → render → sfx → mix → finish → hdr → validate
SKIP_NARRATE=1 episodes/geminids/run.sh stills           # 음성 그대로, 정지화면만
node episodes/geminids/tools/dev_clip.mjs --every 2      # 2초 간격 정지화면(outputs/geminids/dev/)
python3 episodes/geminids/tools/make_stars.py episodes/constellation-drift/stars.json episodes/geminids/stars.json
```

## 지킬 것

- 빛나는 것(`lit()`)은 별, 별똥별(달궈진 알갱이와 자취), 태양, 지구 위의 작은 불빛뿐입니다. 우주의 먼지·지구·파에톤·계기·글자는 무광입니다.
- 화면의 시간 배율은 칩이 말합니다. 장면의 시계를 바꾸면 칩의 글도 함께 바꿉니다.
- 글자는 y 280~1240 안에 둡니다(자막 줄 1380).
- 궤도 그림의 태양·지구·먼지는 실제보다 훨씬 크고 촘촘합니다. 실제 간격은 sparse 장면과 s23 이 말합니다.
