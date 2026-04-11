import pytest
from emotion_detector import predict


def test_predict_returns_expected_keys():
    result = predict("I am so happy today")
    assert "emotion" in result
    assert "emoji" in result
    assert "confidence" in result
    assert "scores" in result


def test_predict_joy():
    result = predict("I am so happy and excited")
    assert result["emotion"] == "joy"


def test_predict_sadness():
    result = predict("I feel so sad and alone")
    assert result["emotion"] == "sadness"


def test_predict_empty_text():
    result = predict("")
    assert result["emotion"] == "neutral"
    assert result["confidence"] == 0.0


def test_predict_whitespace_only():
    result = predict("   ")
    assert result["emotion"] == "neutral"


def test_confidence_between_0_and_1():
    result = predict("I am furious and angry")
    assert 0.0 <= result["confidence"] <= 1.0


def test_scores_sum_to_one():
    result = predict("I am surprised")
    total = round(sum(result["scores"].values()), 1)
    assert total == 1.0

