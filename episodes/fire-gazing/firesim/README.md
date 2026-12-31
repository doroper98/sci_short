# 장작불 계산

내려받은 불 영상, 3D 모델, 이미지 생성 AI 를 쓰지 않는다. 도구는 g++(AVX-512), Python(`bpy` 5.3.1, `OpenEXR`, numpy, scipy, soundfile), ffmpeg.

1. `sh build.sh`
2. `python src/geo.py` — 장작·숯·돌·땅 모양(수식) → `scene/geo.npz`(Git 제외)
3. `python src/mkscene.py` — 카메라와 불빛 자리 → `scene/scene.json`
4. `python src/grains.py` — 실제 장작불 녹음에서 타닥 알갱이를 떼어 냄 → `audio/`(Git 제외). 녹음 출처는 `../sound_credits.md`
5. `python src/events.py`, `python src/addsmall.py` — 터짐 사건표. 불꽃·불똥·번쩍임·소리가 모두 이 표를 쓴다
6. `. ./simenv.sh; ./sim scene/logs.txt scene/ev.txt <폴더> <프레임> 1.6 160 256 0.00625 3` — 유체
7. `python src/plate.py <hero|close> 1.0 20` → `python src/pack.py` — 불빛 자리마다 하나씩 켠 경로추적 그림
8. `./sparks`, `./comp`, `python src/mix.py` — 불똥, 합성, 소리

측정한 계산 시간(코어 4개)은 `../brief.md` 에 적는다.
