# 장작불 계산

내려받은 불 영상, 3D 모델, 이미지 생성 AI 를 쓰지 않는다. 도구는 g++(AVX-512), Python(`bpy` 5.3.1, `OpenEXR`, numpy, scipy, soundfile), ffmpeg.

1. `sh build.sh`
2. `python src/geo.py` — 장작·숯·돌·땅 모양(수식) → `scene/geo.npz`(Git 제외)
3. `python src/mkscene.py` — 카메라와 불빛 자리 → `scene/scene.json`
4. `python src/grains.py` — 실제 장작불 녹음에서 타닥 알갱이를 떼어 냄 → `audio/`(Git 제외). 녹음 출처는 `../sound_credits.md`
5. `python src/events.py`, `python src/addsmall.py` — 터짐 사건표. 불꽃·불똥·번쩍임·소리가 모두 이 표를 쓴다
6. `python src/people.py` — 밤 장면의 사람 넷과 벽난로 장면(사람, 뇌파 모자). 밤 장면은 `python src/people2.py`(모두 등을 보이고 앉은 모습, 카메라 `night2`)로 바꾸었다. `python src/pool.py` — 폭 50 cm 버너와 카메라
7. `sh s_sim.sh` — 62초 장작불(1860프레임)과 불똥. `sh s_pool.sh` — 버너 불꽃(초당 60프레임, 844프레임). 둘을 함께 돌리면 크게 느려진다
8. `python src/plate.py <hero|close|night2|brain> 1.0 20` → `python src/pack.py` — 불빛 자리마다 하나씩 켠 경로추적 그림. 버너는 `SCENE=scene/pool.json`. 밤 장면은 pack 앞에 `python src/retouch_n2.py plates/night2_1080 plates/night2b_1080` — 담요를 뚫고 나온 어깨와 장작 끝을 옆의 천과 나이테로 덮는다
9. `sh allfoot.sh` — 장면별 불 영상(`outputs/fire-gazing/foot/`)과 빛 지도. `sh n2foot.sh` — 밤 장면(night2)과 끝 장면
10. `./cloud 1080 1240 0 270` — 구름. `./tracer <폴더> 844 60 pool_tr.json` → `python src/puffs.py` — 찬 공기의 자취와 너울이 지나는 시각. `python src/puff.py` — 너울의 빠르기 재기
11. `python src/mix.py scene/evx.json <밝기표> 62 firesnd.npz` — 불 소리(알갱이와 바탕). `../run.sh sfx` 가 `../tools/fire_sound.py` 로 영상 시각에 놓는다

측정한 계산 시간(코어 4개)은 `../brief.md` 에 적는다.
