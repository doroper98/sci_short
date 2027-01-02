"""맨 끝의 감성 문장(script.json `"tone": "soft"`)만 부드럽게 읽는다 — 2026-12-31 사용자.
2027-01-02 부터 일반 과학 편에는 쓰지 않는다. 불멍(129)처럼 느낌 자체가 주제인 편만의 예외다.

"저런 감성적인 멘트로 끝날때의 마지막 멘트의 어투도 조금은 부드럽게 끝나는 식으로 규칙을 보강해." → "아 해요체 말고, 내가 말한건
말투를 의미한거였어. 목소리" → 견본 넷(0 그대로 · 1 천천히 · 2 끝을 덜 내림 · 3 더 천천히, 작고 포근하게)을 듣고 "3+플러스 의문문으로".

목소리(F1)는 그대로 두고 다섯 가지만 바꾼다. 값은 모두 config/voice-overrides.json `soft` 한 곳에 둔다(편마다 바꾸지 않는다).
  속도      합성 speed (본문 1.15 → 0.95)
  쉼        감성 문장 앞 gap_before_sec, 감성 문장 사이 gap_between_sec (대본에 gap 을 적으면 그 값이 이긴다)
  말끝      "…니다" 하강을 fall_semitones 로 줄인다. 물음("…까요?")은 손대지 않는다 — 엔진이 이미 끝을 올린다
            (2026-12-31 실측: "괜찮지 않을까요?" 12번 합성에서 모두 "까" 약 150~170 Hz → 끝 236~289 Hz)
  음색      shelf_hz 위를 shelf_db 만큼 깎는다
  크기      본문 문장들의 크기(말소리 RMS 의 가운데값)보다 gain_db 만큼 작게 둔다
"""

from __future__ import annotations

import dataclasses

import numpy as np

from pipeline.narration.script_schema import Script
from pipeline.narration.voice_config import SoftRules, VoiceConfig

SR = 44100
RMS_SEC = 0.02
GATE_DB = -30.0


def is_soft(s) -> bool:  # noqa: ANN001 — script_schema.Sentence
    return s.tone == "soft"


def with_gaps(script: Script, r: SoftRules) -> Script:
    """감성 문장 앞과 사이의 쉼을 채운 새 Script. 대본에 gap 을 직접 적은 자리는 그대로 둔다. Pure function."""
    ss = list(script.sentences)
    for i in range(len(ss) - 1):
        if is_soft(ss[i + 1]) and ss[i].gap is None:
            ss[i] = dataclasses.replace(ss[i], gap=r.gap_between_sec if is_soft(ss[i]) else r.gap_before_sec)
    return dataclasses.replace(script, sentences=tuple(ss))


def voice_for(vc: VoiceConfig) -> VoiceConfig:
    """감성 문장을 합성·보정할 때 쓸 VoiceConfig. 물음("…까요?")은 "니다"로 끝나지 않아 말끝 보정 없이 엔진의 올림 그대로 간다."""
    return dataclasses.replace(vc, supertonic=dataclasses.replace(vc.supertonic, speed=vc.soft.speed),
                               final_fall=dataclasses.replace(vc.final_fall, semitones=vc.soft.fall_semitones))


def shelf(x: np.ndarray, r: SoftRules, sr: int = SR) -> np.ndarray:
    """RBJ 하이 셸프(기울기 1): shelf_hz 위를 shelf_db 만큼. 길이와 시각은 그대로."""
    from scipy.signal import lfilter  # noqa: PLC0415

    if r.shelf_db == 0:
        return x
    a = 10 ** (r.shelf_db / 40)
    w = 2 * np.pi * r.shelf_hz / sr
    c, q = np.cos(w), 2 * np.sqrt(a) * np.sin(w) / 2 * np.sqrt(2)
    num = np.array([a * ((a + 1) + (a - 1) * c + q), -2 * a * ((a - 1) + (a + 1) * c), a * ((a + 1) + (a - 1) * c - q)])
    den = np.array([(a + 1) - (a - 1) * c + q, 2 * ((a - 1) - (a + 1) * c), (a + 1) - (a - 1) * c - q])
    return lfilter(num / den[0], den / den[0], x.astype(np.float64)).astype(x.dtype)


def speech_rms(x: np.ndarray, sr: int = SR) -> float:
    """말소리 부분(가장 큰 20 ms 보다 30 dB 이내)의 RMS. 쉼은 뺀다. Pure function."""
    x = np.asarray(x, dtype=np.float64)
    w = max(1, int(RMS_SEC * sr))
    if len(x) < w:
        return float(np.sqrt(np.mean(x ** 2))) if len(x) else 0.0
    env = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, "same"))
    v = env > env.max() * 10 ** (GATE_DB / 20)
    return float(np.sqrt(np.mean(x[v] ** 2))) if v.any() else 0.0


def gains(audio: dict[str, np.ndarray], soft_ids: list[str], r: SoftRules) -> dict[str, float]:
    """감성 문장 id → 곱할 값. 본문 문장들의 크기의 가운데값보다 gain_db 만큼 작아지게 한다. Pure function."""
    body = [speech_rms(a) for k, a in audio.items() if k not in soft_ids]
    if not body:
        return {k: 1.0 for k in soft_ids}
    target = float(np.median(body)) * 10 ** (r.gain_db / 20)
    return {k: target / max(speech_rms(audio[k]), 1e-9) for k in soft_ids}


__all__ = ["gains", "is_soft", "shelf", "speech_rms", "voice_for", "with_gaps"]
