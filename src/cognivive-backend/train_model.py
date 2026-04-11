import numpy as np
import joblib
import re
import string
from collections import Counter
from math import log

from datasets import load_dataset
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    confusion_matrix,
    classification_report,
)
from sklearn.preprocessing import LabelEncoder


LABEL_NAMES = ["sadness", "joy", "love", "anger", "fear", "surprise"]



def preprocess(text: str) -> list[str]:

    text = text.lower()
    text = text.translate(str.maketrans("", "", string.punctuation))
    tokens = text.split()

    stopwords = {
        "i", "me", "my", "the", "a", "an", "and", "or", "but", "in",
        "on", "at", "to", "for", "of", "with", "is", "was", "it", "that",
        "this", "he", "she", "they", "we", "you", "be", "been", "have",
        "has", "had", "do", "did", "will", "would", "could", "should",
        "not", "no", "so", "if", "as", "up", "out", "its", "are", "were",
    }
    return [t for t in tokens if t not in stopwords and len(t) > 1]


def compute_tf(tokens: list[str]) -> dict:

    counts = Counter(tokens)
    total = len(tokens) if tokens else 1
    return {word: count / total for word, count in counts.items()}


def compute_idf(corpus: list[list[str]]) -> dict:

    N = len(corpus)
    df = Counter()
    for tokens in corpus:
        for word in set(tokens):
            df[word] += 1
    return {word: log(N / count) for word, count in df.items()}


def numpy_tfidf(corpus_texts: list[str], vocab: list[str]) -> np.ndarray:

    tokenised = [preprocess(t) for t in corpus_texts]
    idf = compute_idf(tokenised)
    vocab_index = {word: i for i, word in enumerate(vocab)}

    matrix = np.zeros((len(corpus_texts), len(vocab)), dtype=np.float32)

    for doc_idx, tokens in enumerate(tokenised):
        tf = compute_tf(tokens)
        for word, tf_score in tf.items():
            if word in vocab_index:
                idf_score = idf.get(word, 0.0)
                matrix[doc_idx, vocab_index[word]] = tf_score * idf_score

    return matrix



def load_emotion_dataset():

    print("Downloading dair-ai/emotion dataset from HuggingFace...")
    dataset = load_dataset("dair-ai/emotion", trust_remote_code=True)

    train_texts = dataset["train"]["text"]
    train_labels = dataset["train"]["label"]
    test_texts  = dataset["test"]["text"]
    test_labels = dataset["test"]["label"]

    all_texts  = list(train_texts) + list(test_texts)
    all_labels = list(train_labels) + list(test_labels)

    print(f"Total samples loaded: {len(all_texts)}")
    return all_texts, all_labels


def demo_numpy_tfidf(texts: list[str], labels: list[int], n_samples: int = 500):

    print("\n── NumPy TF-IDF demo (from scratch) ──────────────────────────────")

    sample_texts  = texts[:n_samples]
    sample_labels = labels[:n_samples]

    tokenised = [preprocess(t) for t in sample_texts]
    all_words = [w for tokens in tokenised for w in tokens]
    vocab = list(set(all_words))[:2000]

    print(f"Vocabulary size (capped): {len(vocab)}")

    X = numpy_tfidf(sample_texts, vocab)
    y = np.array(sample_labels)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    clf = LogisticRegression(max_iter=1000, random_state=42)
    clf.fit(X_train, y_train)
    preds = clf.predict(X_test)

    acc = accuracy_score(y_test, preds)
    print(f"NumPy TF-IDF accuracy on {n_samples} samples: {acc:.2%}")
    print("(Lower than sklearn due to small sample + capped vocab — expected)")


def train_final_model(texts: list[str], labels: list[int]):

    print("\n── scikit-learn TF-IDF + Logistic Regression (final model) ───────")

    X_train, X_test, y_train, y_test = train_test_split(
        texts, labels, test_size=0.2, random_state=42, stratify=labels
    )

    print(f"Training samples : {len(X_train)}")
    print(f"Test samples     : {len(X_test)}")


    vectoriser = TfidfVectorizer(
        max_features=10000,
        ngram_range=(1, 2),
        sublinear_tf=True,
        strip_accents="unicode",
        analyzer="word",
        token_pattern=r"\b[a-zA-Z]{2,}\b",
    )

    X_train_vec = vectoriser.fit_transform(X_train)
    X_test_vec  = vectoriser.transform(X_test)



    clf = LogisticRegression(
        C=5,
        max_iter=1000,
        random_state=42,

        solver="lbfgs",
    )

    print("Training Logistic Regression classifier...")
    clf.fit(X_train_vec, y_train)


    preds = clf.predict(X_test_vec)

    accuracy = accuracy_score(y_test, preds)
    f1       = f1_score(y_test, preds, average="weighted")
    cm       = confusion_matrix(y_test, preds)

    print(f"\nAccuracy : {accuracy:.2%}")
    print(f"F1 Score : {f1:.4f} (weighted)")
    print("\nClassification Report:")
    print(classification_report(y_test, preds, target_names=LABEL_NAMES))
    print("Confusion Matrix:")
    print(cm)


    le = LabelEncoder()
    le.fit(list(range(len(LABEL_NAMES))))

    return clf, vectoriser, le


def save_model(clf, vectoriser, le):
    joblib.dump(clf,        "emotion_model.pkl")
    joblib.dump(vectoriser, "tfidf_vectorizer.pkl")
    joblib.dump(le,         "label_encoder.pkl")
    print("\nModel saved:")
    print("  emotion_model.pkl")
    print("  tfidf_vectorizer.pkl")
    print("  label_encoder.pkl")



if __name__ == "__main__":
    texts, labels = load_emotion_dataset()
    demo_numpy_tfidf(texts, labels)
    clf, vectoriser, le = train_final_model(texts, labels)
    save_model(clf, vectoriser, le)
    print("\nDone. Run your FastAPI server to start using the model.")
