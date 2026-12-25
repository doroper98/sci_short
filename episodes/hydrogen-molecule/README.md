# 에피소드 폴더 `hydrogen-molecule` (119 수소 분자)

| 파일 | 내용 |
|---|---|
| `script.json` | 문장(표시 `text` / 발음 `tts`), 장면 id, 문장 뒤 쉼 |
| `model.mjs` | 전자 구름의 점(R·w 가 바뀌어도 이어지는 표집), 밀도, 모스 곡선, 기체 알갱이 |
| `plan.mjs` | 시각표 하나(장면과 소리가 함께 씀), 골짜기의 핵 사이 거리 `valleyR(t)`, `sounds(p)` |
| `world3d.mjs` | three.js 무대 도구와 이 편의 물체(점 구름·껍질·물결 띠·능선·골짜기·관·불꽃·풍선) |
| `scenes.mjs` | 장면 열 개(모두 drawThree 3D) |
| `kit.mjs` | 머리글·포스터·이름표·맺음 |
| `sound.json` | `make_sound.mjs` 가 만든다(손으로 고치지 않음) |

```bash
node episodes/hydrogen-molecule/make_sound.mjs --timeline outputs/hydrogen-molecule/narration/timeline.json
node episodes/hydrogen-molecule/tools/still.mjs OUTDIR 0 1 2      # 지정한 시각의 정지화면
episodes/hydrogen-molecule/run.sh                                 # 전체 순서
```

기획·출처·단순화·검증은 `brief.md`. 자세한 순서와 API 는 [pipeline/README.md](../../pipeline/README.md).
