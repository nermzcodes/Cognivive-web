import joblib
import numpy as np
from pathlib import Path

MODEL_DIR = Path(__file__).parent

LABEL_NAMES = ["sadness", "joy", "love", "anger", "fear", "surprise"]

EMOJI_MAP = {
    "sadness":  "😔",
    "joy":      "😊",
    "love":     "🥰",
    "anger":    "😠",
    "fear":     "😨",
    "surprise": "😲",
}


_clf        = None
_vectoriser = None


def _load_models():
    global _clf, _vectoriser
    if _clf is None:
        _clf        = joblib.load(MODEL_DIR / "emotion_model.pkl")
        _vectoriser = joblib.load(MODEL_DIR / "tfidf_vectorizer.pkl")


def predict(text: str) -> dict:

    _load_models()

    if not text or not text.strip():
        return {
            "emotion":    "neutral",
            "emoji":      "😐",
            "confidence": 0.0,
            "scores":     {label: 0.0 for label in LABEL_NAMES},
        }

    vec = _vectoriser.transform([text.strip()])


    proba = _clf.predict_proba(vec)[0]

    scores = {
        label: round(float(proba[i]), 4)
        for i, label in enumerate(LABEL_NAMES)
    }

    top_index  = int(np.argmax(proba))
    top_label  = LABEL_NAMES[top_index]
    confidence = round(float(proba[top_index]), 4)

    return {
        "emotion":    top_label,
        "emoji":      EMOJI_MAP.get(top_label, ""),
        "confidence": confidence,
        "scores":     scores,
    }

