# 83 핵폭탄 — `nuclear-bomb`

옛 21 수소폭탄(`episodes/hydrogen-bomb/`, 고치지 않음)을 새 번호·새 slug 로 새로 만든 편. 완성본: [finals/83-nuclear-bomb](../../finals/83-nuclear-bomb/README.md). 기획·출처·범위·대본 검수: [brief.md](brief.md).

| 파일 | 내용 |
|---|---|
| `script.json` | 대본 21문장(표시 `text` / 발음 `tts`), `lead_sec` 0.2 |
| `ame.json` | AME2020 원자 질량과 핵자당 결합 에너지(IAEA AMDC `mass_1.mas20` 에서 뽑음 — 출처는 파일의 `_source`) |
| `model.mjs` | **한 자**: 질량 결손(U-235 + n → Ba-141 + Kr-92 + 3n, D + T → He-4 + n), 히로시마 15 kt → 0.698 g · 15,000 칸, 같은 1 kg 의 에너지 비, 연쇄반응의 단계·시간 배율, 연쇄 나무, 임계질량 개념 모형(`pHit` · `radiusForK`), 수소폭탄 시험의 히로시마 배수, 결합 에너지 곡선 |
| `kit.mjs` | 공통 부품: 머리글·포스터·맺음(63 의 2026-12-08 배치), 원자핵(무광 알갱이), 중성자·섬광·에너지 화살표(`lit`), 에너지 격자(칸 하나 = TNT 1톤), 질량 막대, 1원 동전, 로그 자 |
| `plan.mjs` | 같은 시계: 장면과 소리가 함께 쓰는 시각표(낱말 시각은 tts 표기) + 소리 사건 |
| `scenes.mjs` | 장면 아홉(hook · origin · essence · chain · critical · hiroshima · fusion · yields · close) |
| `make_sound.mjs` | `plan.mjs` 에서 `sound.json` 을 만든다(손으로 고치지 않는다) |
| `tools/still.mjs`, `tools/fm_test.mjs` | 개발용 — 지정한 시각의 정지화면 / 첫 3.2초만 렌더해 첫 순간 점검 |

```bash
node episodes/nuclear-bomb/make_sound.mjs                          # 대본·시각이 바뀌면 다시
SKIP_NARRATE=1 episodes/nuclear-bomb/run.sh stills render sfx mix finish hdr validate
node episodes/nuclear-bomb/tools/still.mjs /tmp/st 0 1 2            # 몇 장만
```

- 범위: 교과서 수준의 물리만(질량 결손, 연쇄반응·임계질량의 개념, '핵분열이 핵융합을 일으킨다'). 장치의 구조·재료·수치, 폭발 불덩이·버섯구름, 사람·도시의 파괴는 그리지 않는다(brief.md '다루지 않는 범위').
- 색의 역할: 난색 = 에너지(격자·섬광·에너지 막대), 한색 = 질량·중성자·견주는 쪽. 원자핵의 알갱이는 무채색 무광.
- 빛나는 것(`lit()`): 날아가는 중성자, 쪼개짐·합쳐짐의 섬광, 에너지 화살표·막대, 격자의 '방금 찬 띠'. 원자핵·저울·덩어리·질량 막대·계기·글자는 무광.
