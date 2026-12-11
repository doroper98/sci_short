# 98 우주 사진의 색은 진짜 색일까 — `space-photo-color`

완성본: [finals/98-space-photo-color](../../finals/98-space-photo-color/README.md). 기획·출처·대본 검수: [brief.md](brief.md).

| 파일 | 내용 |
|---|---|
| `script.json` | 대본 22문장(표시 `text` / 발음 `tts`), `lead_sec` 0.2 |
| `model.mjs` | **한 자**: NASA WFI 필터 여덟의 띠, 은하 중심 사진의 색 배정(파랑 = F062 + F106, 초록 = F158, 빨강 = F184 + F213), 흑체 별빛, 소광 법칙(A_V 30 · 2 μm 2.5 등급에 맞춘 거듭제곱), 먼지 지도·별 목록(씨앗 고정), 판마다의 픽셀 값과 asinh 늘이기, 흰색 맞춤, 흑백 판·색 입힌 판·합성 판(= 다섯 판의 합)·별빛 마스크·맨눈 그림(원뿔세포 모형), 휴대전화 필터 |
| `kit.mjs` | 공통 부품: 머리글·포스터·맺음(63·83 의 2026-12-08 배치), 사진 판(판 그리기 · 흑백 → 색 · 겹치기 · 격자 자리), 계기(파장 자 · 필터 띠 · 별빛 곡선 · 판 값 막대), 빛 알갱이·빛줄기(lit), 빛 지도 도구 |
| `plan.mjs` | 같은 시계: 장면과 소리가 함께 쓰는 시각표(낱말 시각은 tts 표기), 검출기 격자의 빛 알갱이 도착(포아송, 씨앗 고정) + 소리 사건 |
| `scenes.mjs` | 장면 열하나(hook · release · detector · essence · filters · infrared · assign · dust · eye · phone · close) |
| `make_sound.mjs` | `plan.mjs` 에서 `sound.json` 을 만든다(손으로 고치지 않는다) |
| `tools/fm_test.mjs` | 개발용 — 첫 3.2초만 렌더(첫 순간 점검 미리 재기) |
| `tools/still.mjs` | 개발용 — 지정한 시각의 정지화면만 |

```bash
node episodes/space-photo-color/make_sound.mjs                        # 대본·시각이 바뀌면 다시
SKIP_NARRATE=1 episodes/space-photo-color/run.sh stills render sfx mix finish hdr validate
node episodes/space-photo-color/tools/still.mjs /tmp/st 0 1 2          # 몇 장만
```

- NASA 사진은 쓰지 않는다. 화면의 별밭·흑백 판·합성 색은 모두 `model.mjs` 의 계산값이고, 화면에 "계산으로 다시 그린 그림(모형) · 별 수는 줄임"이라고 적는다.
- 색의 역할: 사진 판 안의 색(합성 색, 배정된 파랑·초록·빨강)은 무대 위의 설명 대상이다. 바탕·글자·이름표·계기 틀·막대는 film 팔레트(무채색 + 난색 하나·한색 하나)로 둔다.
- 빛나는 것(`lit()`): 합성 판의 별빛(계산한 별빛 마스크를 빛 지도에만 찍음 — 화면은 그대로), 떨어지는 빛 알갱이, 별에서 필터 띠로 가는 빛줄기. 흑백 판·색 입힌 판·계기·글자는 무광.
- 모델 값을 바꾸면(흰색 맞춤, 소광, 별 목록) 판이 모두 다시 계산된다 — 첫 순간 점검을 `tools/fm_test.mjs` 로 다시 잰다.
