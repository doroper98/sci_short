# 배경음악

이 폴더의 `registry.json`이 권리와 해시의 기준입니다.

## 기본곡 — Life in Silico (2026-12-29 사용자 결정)

새로 만드는 모든 편에 깔립니다. 사용자가 올린 파일 그대로이며 Git 에 있습니다(`sb_lifeinsilico.mp3`).

- 곡: "Life in Silico", Scott Buckley, <https://www.scottbuckley.com.au/library/life-in-silico/>
- 라이선스: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). 출처를 적으면 상업적 이용과 재배포가 됩니다.
- 출처 문구(작곡가 지정, 글자 그대로): `'Life in Silico' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au`
- 유튜브 설명란에 문구가 없으면 작곡가 쪽에서 저작권 신고가 들어올 수 있습니다. `publish/` 가 유튜브 설명·인스타·틱톡 캡션에 자동으로 넣습니다.
- 영상에서는 길이를 자르고 크기를 고르게 맞춰 씁니다. 파일 자체는 고치지 않았습니다.

다른 음악 파일(mp3·wav·m4a)은 Git에 넣지 않습니다.

## 지정 방법

보통은 쓸 것이 없습니다. 곡과 크기는 `config/music.json` 한 곳에서 정하고, 이미 만든 편의 목록도 그 파일에 있습니다.
어느 편만 다르게 하려면 그 편 `sound.json`에 `music` 블록을 씁니다.

```json
"music": {"id": "life_in_silico", "under_db": 23, "start_sec": 20}
"music": {"enabled": false, "reason": "사용자: 이 편은 음악 빼"}
```

- `id`: `registry.json`의 키. 또는 `"file": "assets/music/내파일.mp3", "credit": "표기 문구"`로 직접 지정.
- `under_db`: 말하는 동안 음악 RMS를 내레이션 RMS보다 몇 dB 아래로 둘지. `config/music.json` `range_db`(20.5~24.5) 밖이면 멈춥니다.
- `duck_db`: 말할 때 추가로 내리는 깊이. 기본 0(말 사이에서도 같은 높이).
- `enabled: false`는 `reason`이 있을 때만 듣습니다. 앞 편에서 복사해 온 `enabled: false` 때문에 음악이 조용히 빠지는 것을 막습니다.

`run.sh`가 `resolve_music.py`로 곡을 정해 `mix.py`에 넘기고, `finish.py`가 표기 문구를 `validation.json`과 mp4 태그에 기록합니다.
음원이 없거나 해시가 다르면 멈춥니다. `NO_MUSIC=1`로 만든 새 편은 `validate.py`가 FAIL로 칩니다.

## 파일 받기

- `zabriskie_patriarch`: `doroper98/osint_generator` 커밋 `bd37b582…`의 `assets/audio/bgm/` 파일을 그대로 복사했습니다.
  ```bash
  git -C /path/to/osint_generator fetch --depth=1 origin bd37b582bfd78859df89a893670cc191b4072718
  git -C /path/to/osint_generator show "FETCH_HEAD:assets/audio/bgm/The Life and Death of a Certain K. Zabriskie, Patriarch - Chris Zabriskie.mp3" > assets/music/zabriskie-patriarch.mp3
  sha1sum assets/music/zabriskie-patriarch.mp3   # c0ddb7b38ee7866c32d2510a84125cf611a54e93
  ```
- `zabriskie_mario_bava`: `registry.json`의 `source_url`(archive.org). 이 환경에서는 호스트가 차단되어 있습니다.

## 선택 기준

- 말소리 대역(300~3000 Hz)이 비어 있고 박자가 약한 곡. 
- Kevin MacLeod 곡은 Content ID 사전 등록 공지(osint 기록)로 쓰지 않습니다.
