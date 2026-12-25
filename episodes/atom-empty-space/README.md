# 에피소드 폴더 `atom-empty-space` (121 원자의 빈 공간)

| 파일 | 내용 |
|---|---|
| `script.json` | 문장(표시 `text` / 발음 `tts`), 장면 id, 문장 뒤 쉼 `gap` |
| `model.mjs` | 원자의 전자 구름 점, 두 구름의 겹침 S(d), 에너지 E(d), 힘 F(d), 올라간 칸 수, 별의 두 힘, 야구장 자 |
| `plan.mjs` | 시각표 하나(장면·소리가 함께 씀)와 두 원자의 거리 d(t), `sounds(p)` |
| `hand.mjs` | 손 메시(캡슐의 부드러운 합 → 표면 그물). 켤 때 한 번 만든다(약 1초) |
| `world3d.mjs` | three.js 무대 — 손·책상·구름의 점·핵·전자·계단·저울·야구장과 콩·지구·화살표·돋보기 |
| `scenes.mjs` | 장면 11개. 무대는 모두 drawThree 3D, 2D 는 글·이름표·계기·자막 |
| `kit.mjs` | 머리글·포스터·이름표·맺음 |
| `make_sound.mjs` → `sound.json` | 설명용 합성음 사건(손으로 고치지 않는다) |

`brief.md` 는 기획·모형과 실제의 구분·출처·검증 메모, `render.mjs` 와 `run.sh` 는 고치지 않는다.

```bash
episodes/atom-empty-space/run.sh                       # narrate → sound → stills → render → sfx → mix → finish → hdr → validate
node episodes/atom-empty-space/tools/still.mjs OUTDIR 0 1.0 2.0   # 정지화면 몇 장
node episodes/atom-empty-space/tools/render_part.mjs --a 0 --n 1100 --out outputs/atom-empty-space/parts/p0   # 나눠 렌더 → tools/join_parts.sh
```

HDR: 빛나는 것은 `world3d.mjs` 의 glowMat 물체(막는 칸의 테두리, 올라간 에너지, 백색왜성, 중성미자)뿐이고 빛 지도에 자동으로 찍힌다.
