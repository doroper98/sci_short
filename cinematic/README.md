# 한 방울의 소금 · 빛을 가둔 상자

11~16세를 위한 두 편의 독립 과학 단편이다. 두 작품 모두 세로 화면, 24 fps, 한국어 내레이션과 자막, 자체 작곡한 음악과 음향을 사용했다. 이 폴더는 비교용이며 게시 대기열과 연결하지 않는다.

[한 방울의 소금 · MP4](salt.mp4)　[빛을 가둔 상자 · MP4](light.mp4)

시청용 파일은 540×960 H.264 / AAC로 인코딩했다. GitHub에서 재생이 어려우면 파일의 Download raw file을 선택한다.

## 한 방울의 소금

물방울이 마르며 결정이 생기는 장면에서 출발한다. 결정 격자 안으로 들어가 나트륨 이온 하나가 물에 둘러싸여 이동하는 과정을 좇는다. 마지막에는 같은 시간 동안 결정 표면을 떠나는 양과 다시 붙는 양이 같은 상태를 보인다.

[미국화학회 수화 설명](https://www.acs.org/middleschoolchemistry/lessonplans/chapter5/lesson3.html) · [미국화학회 재결정 실험](https://www.acs.org/education/resources/k-8/inquiryinaction/fifth-grade/chapter-1-investigating-matter-at-the-particle-level/lesson-1-3--dissolving-and-back-again.html)

## 빛을 가둔 상자

히로시마를 추모하는 종이학에서 시작해 빛이 상자의 경계를 통과할 때 달라지는 질량을 살펴본다. 원자핵의 결합과 정지 질량의 차이를 운동으로 연결한다. 히로시마의 역사적 에너지 추정치를 기준으로 약 63조 J에 해당하는 질량 차이를 0.7 g으로 반올림했다.

[히로시마시 자료](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/003/332/23219.pdf#page=2) · [NIST 빛의 속도](https://physics.nist.gov/cuu/Constants/Value/c.html) · [질량과 에너지](https://www.einstein-online.info/en/explandict/equivalence-between-mass-and-energy/) · [OpenStax 핵결합 에너지](https://openstax.org/books/university-physics-volume-3/pages/10-2-nuclear-binding-energy)

두 편의 입자 크기와 수, 색, 움직이는 시간, 저울의 눈금은 설명용 모형이다. 종이학은 추모의 상징이다. 실제 사건 영상이나 정량 시뮬레이션을 사용하지 않았다.

## 제작과 재현

C++17과 OpenMP로 카메라, 결정면, 입자, 빛의 산란과 수면 반사를 계산했다. 원본 렌더는 900×1600, 자막과 음악을 합친 전달본은 1080×1920이다. 대화에 고화질 전달본을 제공한다. GitHub에는 용량을 줄인 시청용 영상이 들어간다.

기준은 fa33a0d1eb010e4e738d4a5e51d1b37957f0a8fb다. 저장소의 표준 음성 환경과 모델을 먼저 준비하고 NARRATE_PY에 해당 Python의 경로를 지정한다. 렌더 환경은 g++, FFmpeg 6, libass, Noto Serif CJK KR, Noto Sans CJK KR, Python과 numpy, scipy, soundfile, pillow를 사용한다.

이 폴더에서 `bash reproduce.sh`를 실행한다. 음성은 Supertonic 3 F1과 MMS 정렬을 사용한다. 음성 후보 선택과 환경에 따라 시점이 조금 달라질 수 있다. 화면과 소리는 각각 src/film.cpp와 score.py에서 생성한다. 자막과 화면 내 글자는 type.py에서 구성한다. 기기별 소리와 화면의 체감 품질은 확인하지 못했다.
