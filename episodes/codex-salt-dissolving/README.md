# 용해 · 비교 영상 소스

[기획과 검수](brief.md) · [대본](script.json) · [전달 기록](../../compare/codex-76-salt-dissolving/README.md)

기준 커밋은 `fa33a0d1eb010e4e738d4a5e51d1b37957f0a8fb`다. 저장소의 렌더 환경과 표준 내레이션 환경, 모델과 글꼴을 준비한다. Node 22, FFmpeg 및 FFprobe 6을 사용했다. 렌더 환경은 `VENV`, 내레이션 환경은 `NVENV`로 지정할 수 있다. 음성 관련 설정은 공용 설정 파일을 그대로 읽는다.

저장소 루트에서 다음 명령으로 한 편을 재생성한다.

```bash
episodes/codex-salt-dissolving/run.sh
python -m pipeline.first_moment outputs/codex-salt-dissolving/final/codex-salt-dissolving.mp4
```

결과는 `outputs/codex-salt-dissolving/final/`에 기록한다. 표준 검증은 HDR까지 요구한다. 모델의 실행 환경과 음성 후보 선택이 달라지면 재합성 결과에는 차이가 날 수 있다.

## 파일 역할

- `art.mjs`와 `scenes.mjs`에서 도형과 움직임을 정의한다. `render.mjs`가 실측 음성 시각을 읽고 SDR 영상과 HDR 빛 지도를 렌더한다.
- `phrases.json`은 자막을 끊을 어절만 지정한다. `subtitle.py`가 저장소의 문자 대응 함수로 원래 MMS 시각을 찾아 자막을 생성한다. 시각을 추정하지 않는다.
- `sound.json`은 자체 합성기인 `foley.py`의 악보다. 각 배열은 기준 시각 또는 단어, 오프셋 초, 음색, 주파수, 레벨, 좌우 위치, 지속 시간 순이다. 배경음악과 외부 음원은 없다.
- 전체 합성 뒤 화면만 다시 볼 때는 `episodes/codex-salt-dissolving/run.sh stills`를 사용한다. 실측한 자막을 포함해 25개 시점을 확인한다.
