# 에피소드 폴더 `gene-scissors`

`python pipeline/new_episode.py <slug> --title "…"`로 만든 폴더입니다. 직접 쓰는 파일은 셋입니다.

| 파일 | 내용 |
|---|---|
| `script.json` | 문장(표시 `text` / 발음 `tts`), 장면 id, 문장 뒤 쉼 `gap`. 스키마: `pipeline/narration/script_schema.py` |
| `scenes.mjs` | `theme`, `scenes.{id}(stage, t, p, ctx)`, 선택 `overlays`, `titles`, `captionLayout`, `events` |
| `sound.json` | 설명용 소리 사건(`events`)과 선택 배경음(`ambient`, 기본 꺼짐). 사건 시각은 화면과 공유 |

이 편은 시각표를 따로 둡니다(99 압전 점화기와 같은 방식).

| 파일 | 내용 |
|---|---|
| `plan.mjs` | 같은 시계 하나 — 낱말 시각과 '자르기 한 번'의 모양. 장면과 소리가 모두 이것을 읽습니다 |
| `make_sound.mjs` | `plan.mjs` 로 `sound.json` 을 만듭니다. `sound.json` 은 손으로 고치지 않습니다 |
| `world3d.mjs` | 3D 무대 — 이중나선·안내 RNA·단백질·두 날·본보기 가닥·세균·바이러스·크리스퍼 구간·햇수 막대·글자 칸·적혈구 |
| `tools/still.mjs` | 원하는 시각의 스틸만 뽑습니다(`node episodes/gene-scissors/tools/still.mjs <폴더> 0 12 45 …`) |
| `tools/render_part.mjs`·`tools/join_parts.sh` | 영상의 한 구간만 렌더하고(3D 소프트웨어 렌더가 느려 네 구간을 나란히), 다시 인코딩 없이 이어 붙입니다(113 로켓 나선과 같은 도구) |

`brief.md`는 기획·단순화·검증 메모, `render.mjs`와 `run.sh`는 보통 고치지 않습니다.

```bash
episodes/gene-scissors/run.sh                       # narrate → stills → render → sfx → mix → finish → hdr → validate
episodes/gene-scissors/run.sh stills                # 스틸만 다시 (outputs/gene-scissors/stills/contact-sheet.jpg, 빛 지도 contact-sheet-hdr.jpg)
SCISHORT_ROOT=$PWD node episodes/gene-scissors/render.mjs --stills --safe   # 플랫폼 UI 영역 겹쳐 보기
```

HDR 판(2026-11-15): 빛나는 것(에너지·신호)은 `scenes.mjs` 에서 `lit(stage, c => …)` 안에서 그립니다. `hdr` 단계가 `outputs/gene-scissors/final/hdr/gene-scissors.hdr.mp4` 를 만듭니다. 규칙은 [docs/HDR.md](../../docs/HDR.md).

3D 무대(2026-12-17): 열 장면의 무대를 모두 `world3d.mjs` 안의 three.js 메시로 세웁니다(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다'). 2D 로 남는 것은 글(머리말·자막·이름표·숫자)과 계기 막대뿐입니다. 조명은 `pipeline/render/three3d.mjs` 가 스스로 넣으므로 장면에서 더하지 않고, 빛나는 것(신호·맞은 글자·끊긴 틈·햇수 점)만 `glowMat()` 로 그려 빛 지도에 찍습니다.

`world3d.mjs` 의 자: 1 단위 = 100 px, `zoom` 1 이면 화면 너비가 10.8 단위입니다(나선 전체가 10.4 단위). `focus(mx, my, zoom, {pitch, dy})` 가 모형의 한 점을 y 420~1260 띠 가운데로 끌어오고, `atModel(mx, my)` 가 그 점의 화면 자리를 돌려주어 이름표를 붙입니다. `show('dna' | 'origin' | 'history' | 'cell')` 로 무대를 바꿉니다.

실제 목소리가 나오기 전에 스틸을 보려면 미리 보기 시각표를 만들어 `TL` 로 넘깁니다(음절당 고른 길이라 밤 렌더의 시각과는 다릅니다).

제작 차례(narrate 뒤에 소리부터 만듭니다):

```bash
episodes/gene-scissors/run.sh narrate
episodes/gene-scissors/run.sh stills                  # stills·render·sfx 는 시작할 때 make_sound.mjs 로 sound.json 을 다시 만든다
# 렌더는 네 구간을 나란히(2026-12-19 완성본: 4,484 프레임을 1,121 프레임씩)
for i in 0 1 2 3; do node episodes/gene-scissors/tools/render_part.mjs --a $((i*1121)) --n 1121 --out outputs/gene-scissors/parts/p$i & done; wait
episodes/gene-scissors/tools/join_parts.sh
SKIP_NARRATE=1 episodes/gene-scissors/run.sh sfx mix finish hdr validate
```

`scenes.mjs`의 장면 id는 `script.json`의 `scene` 값과 같아야 합니다(hook · origin · history · essence · find · pair · cut · repair · case · close).
자세한 순서와 API는 [pipeline/README.md](../../pipeline/README.md).
