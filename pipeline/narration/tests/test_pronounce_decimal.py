"""소수점 꼴(2026-12-02 사용자: "백구쩜 오도" — 점도 쩜으로, 쩜 뒤에 살짝 쉬었다가)."""
from pipeline.narration import pronounce as pr

RULE = ("쩜", True, True)


def test_explicit_and_auto_tts_get_the_same_form():
    assert pr.apply_decimal("109.5도씩", "백구점오도씩", RULE) == ("백구 쩜 오도씩", [("백구점오", "백구 쩜 오")])
    auto = pr.auto_tts("각도는 104.5도로")                         # 자동 변환은 "백사 점 오 도"
    out, done = pr.apply_decimal("각도는 104.5도로", auto, RULE)
    assert "백사 쩜 오" in out and done


def test_only_as_many_as_decimals_in_text_and_not_other_words():
    text, tts = "꼭짓점을 향해 109.5도", "꼭찌쩜을 향해 백구점오도"
    assert pr.apply_decimal(text, tts, RULE)[0] == "꼭찌쩜을 향해 백구 쩜 오도"     # 꼭찌쩜은 그대로
    assert pr.apply_decimal("만점이에요", "만점이에요", RULE) == ("만점이에요", [])   # 소수가 없으면 손대지 않음
    assert pr.apply_decimal("2.45 GHz 와 0.5", "이점사오 기가헤르츠 와 영점오", RULE)[0] == "이 쩜 사오 기가헤르츠 와 영 쩜 오"


def test_space_options_and_repo_rule():
    assert pr.apply_decimal("1.5", "일점오", ("쩜", False, True))[0] == "일쩜 오"
    assert pr.load_decimal_rule() == ("쩜", True, True)              # config/pronunciation.json


def test_words_containing_jeom_are_left_alone():
    """#198 Codex 리뷰 P2: '차이점이' 의 '이점이'를 숫자로 보지 않는다."""
    out, done = pr.apply_decimal("차이점이 0.5초입니다.", "차이점이 영점오초입니다.", RULE)
    assert out == "차이점이 영 쩜 오초입니다." and done == [("영점오", "영 쩜 오")]


def test_repeated_and_missing_decimals():
    out, done = pr.apply_decimal("0.5 와 0.5", "영점오 와 영점오", RULE)
    assert out == "영 쩜 오 와 영 쩜 오" and len(done) == 2
    out, done = pr.apply_decimal("값은 1.25", "값은 일점이오", RULE)     # 읽기가 다르면(일점이오 ≠ 일 점 이오?) 찾는다
    assert out == "값은 일 쩜 이오"
    out, done = pr.apply_decimal("값은 3.7", "값은 셋 정도", RULE)       # 읽기가 없으면 알리기만
    assert out == "값은 셋 정도" and done == [("3.7", None)]
    assert pr.apply_decimal("1,234.5 원", "천이백삼십사점오 원", RULE)[0] == "천이백삼십사 쩜 오 원"


def test_units_and_particles_starting_with_a_numeral_syllable():
    """#200 Codex 리뷰 P2: 소수 바로 뒤(앞)의 '일'·'이' 같은 낱말은 표시 텍스트의 그 글자를 읽은 것 — 바꾼다."""
    for text, want in [("주기는 1.5일입니다.", "주기는 일 쩜 오일입니다."),
                       ("0.5이상이면", "영 쩜 오이상이면"),
                       ("11.5일", "십일 쩜 오일"),
                       ("이1.5", "이일 쩜 오")]:
        out, done = pr.apply_decimal(text, pr.auto_tts(text), RULE)
        assert out == want and done and done[0][1], (text, out, done)


def test_longer_fraction_of_another_number_is_not_taken():
    """소수부가 더 긴 다른 수의 읽기('오육')를 1.5 의 읽기로 잡지 않는다 — 뒤 글자가 표시 텍스트와 다르면 건너뜀."""
    out, done = pr.apply_decimal("1.5배", "일 점 오육배", RULE)
    assert out == "일 점 오육배" and done == [("1.5", None)]
    out, done = pr.apply_decimal("1.5일", "일 점 오육일", RULE)   # 뒤 글자 '일' 만 허용, '육' 은 아님
    assert out == "일 점 오육일" and done == [("1.5", None)]
