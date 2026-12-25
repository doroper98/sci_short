# 에피소드 폴더 `proton-mass` (118 양성자의 질량)

| 파일 | 내용 |
|---|---|
| `script.json` | 문장(표시 `text` / 발음 `tts`), 장면 id, 문장 뒤 쉼 |
| `model.mjs` | 질량의 몫, 에너지 점의 소용돌이, 쿼크의 길, 상자 속 빛의 길, 사람 뼈대, 전자 빔 |
| `plan.mjs` | 시각표 하나(장면과 소리가 함께 씀), 고무줄 `stretch(t)`, `sounds(p)` |
| `world3d.mjs` | three.js 무대 도구와 이 편의 물체(양성자·글루온 끈·블록·거울 상자·저울·사람·격자) |
| `scenes.mjs` | 장면 열둘(모두 drawThree 3D) |
| `kit.mjs` | 머리글·포스터·이름표·맺음 |
| `sound.json` | `make_sound.mjs` 가 만든다(손으로 고치지 않음) |

```bash
node episodes/proton-mass/make_sound.mjs --timeline outputs/proton-mass/narration/timeline.json
node episodes/proton-mass/tools/still.mjs OUTDIR 0 1 2      # 지정한 시각의 정지화면
episodes/proton-mass/run.sh                                 # 전체 순서
```

기획·출처·단순화·검증은 `brief.md`. 자세한 순서와 API 는 [pipeline/README.md](../../pipeline/README.md).
