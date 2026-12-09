import logging
from functools import lru_cache

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.core.config import settings

logger = logging.getLogger(__name__)


def tfidf_similarity(left: str, right: str) -> float:
    if not left.strip() or not right.strip():
        return 0.0
    try:
        vectors = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True).fit_transform([left, right])
    except ValueError:
        return 0.0
    return float(np.clip(cosine_similarity(vectors[0], vectors[1])[0, 0], 0, 1))


@lru_cache
def semantic_model(path: str):
    if not path:
        return None
    try:
        from sentence_transformers import SentenceTransformer

        return SentenceTransformer(path, local_files_only=True, trust_remote_code=False, device="cpu")
    except Exception:
        logger.warning("Semantic model unavailable. Using TF-IDF fallback.", exc_info=True)
        return None


def semantic_similarity(left: str, right: str) -> float | None:
    model = semantic_model(settings().semantic_model_path)
    if model is None:
        return None
    if not left.strip() or not right.strip():
        return 0.0
    try:
        vectors = model.encode([left[:12000], right[:12000]], normalize_embeddings=True, show_progress_bar=False)
        return float(np.clip(np.dot(vectors[0], vectors[1]), 0, 1))
    except Exception:
        logger.warning("Semantic inference failed. Using TF-IDF fallback.", exc_info=True)
        return None


def combine(components: dict[str, float | None], weights: dict[str, float]):
    denominator = sum(weights[name] for name, score in components.items() if score is not None)
    if not denominator:
        return None, {}
    applied = {name: round(weights[name] * 100 / denominator, 2) for name, score in components.items() if score is not None}
    overall = sum(score * weights[name] for name, score in components.items() if score is not None) / denominator
    return round(overall, 1), applied


def coverage(known: set[int], requested: set[int]):
    return len(known & requested) * 100 / len(requested) if requested else None


def score_match(known: set[int], required: set[int], optional: set[int], evidence: str, description: str, names):
    keys = ("required_coverage", "semantic_similarity", "tfidf_similarity", "optional_coverage")
    weights = dict(zip(keys, settings().weights, strict=True))
    semantic = semantic_similarity(evidence, description)
    if semantic is None:
        weights["tfidf_similarity"] += weights["semantic_similarity"]
    components = {
        "required_coverage": coverage(known, required),
        "semantic_similarity": semantic * 100 if semantic is not None else None,
        "tfidf_similarity": tfidf_similarity(evidence, description) * 100,
        "optional_coverage": coverage(known, optional),
    }
    total, applied = combine(components, weights)
    matched = sorted(names(skill) for skill in known & (required | optional))
    missing = sorted(names(skill) for skill in required - known)
    return {
        "overall": total or 0.0, "components": {key: round(value, 1) if value is not None else None for key, value in components.items()},
        "weights": applied, "matched": matched, "missing_required": missing,
        "missing_optional": sorted(names(skill) for skill in optional - known),
        "method": "Hybrid semantic and lexical" if semantic is not None else "TF-IDF fallback",
        "explanation": "Compatibility combines skill coverage and text similarity on a 0–100 scale.",
        "improvements": [f"Build evidence of {skill} before adding it to your resume." for skill in missing[:5]],
    }
