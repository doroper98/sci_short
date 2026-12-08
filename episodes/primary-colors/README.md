# 63 빛의 삼원색과 색의 삼원색 — `primary-colors`

완성본: [finals/63-primary-colors](../../finals/63-primary-colors/README.md). 기획·출처·대본 검수: [brief.md](brief.md).

| 파일 | 내용 |
|---|---|
| `script.json` | 대본 19문장(표시 `text` / 발음 `tts`), `lead_sec` 0.2 |
| `model.mjs` | **한 자**: 380~720 nm 스펙트럼, 세 원뿔세포 감도(봉우리 564·534·420 nm, 모양은 모형), 빛의 삼원색 스펙트럼과 흰색 맞춤, 세 세포 반응 → M⁻¹ → 화면 색, 흰 등·종이·잉크 반사율(이상적인 잉크 / 실제 잉크), 조건 등색, 맥스웰 리본의 판 밝기 |
| `kit.mjs` | 공통 부품: 머리글·포스터·맺음(88 전류의 2026-12-08 배치), 벤 그림(칸의 색을 화소마다 덮임으로 섞어 계산), 계기(스펙트럼 판·세 세포 막대·보이는 색), 빛 지도 도구 |
| `plan.mjs` | 같은 시계: 장면과 소리가 함께 쓰는 시각표(낱말 시각은 tts 표기) + 소리 사건 |
| `scenes.mjs` | 장면 일곱(hook · origin · eye · add · sub · pair · close) |
| `make_sound.mjs` | `plan.mjs` 에서 `sound.json` 을 만든다(손으로 고치지 않는다) |
| `tools/still.mjs` | 개발용 — 지정한 시각의 정지화면만 |

```bash
node episodes/primary-colors/make_sound.mjs                        # 대본·시각이 바뀌면 다시
SKIP_NARRATE=1 episodes/primary-colors/run.sh stills render sfx mix finish hdr validate
node episodes/primary-colors/tools/still.mjs /tmp/st 0 1 2          # 몇 장만
```

- 색의 역할: 무대 위의 빨강·초록·파랑·청록·자홍·노랑은 모두 `model.mjs` 의 계산값(설명 대상)이다. 바탕·글자·이름표·계기 틀·막대는 film 팔레트(무채색 + 난색 하나·한색 하나)로 둔다.
- 빛나는 것(`lit()`): 빛 원반(빛 지도 0.35), 등의 렌즈와 빛줄기, 환등기 빛줄기와 겹쳐 비춘 색, 휴대전화 화면과 부화소, 눈으로 들어가는 빛 한 줄기, 반응한 원뿔세포 끝. 잉크·종이·리본·필터는 무광.
