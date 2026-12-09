import re

from app.ml.scoring import combine, semantic_similarity


def evaluate_answer(answer: str, concepts: list[str], exemplar: str, category: str):
    normalized = answer.casefold().replace("–", "-").replace("—", "-")
    matched = [concept for concept in concepts if re.search(rf"(?<![\w+#]){re.escape(concept.casefold())}(?![\w+#])", normalized)]
    missing = [concept for concept in concepts if concept not in matched]
    tokens = re.findall(r"\b[\w'-]+\b", normalized)
    completeness = min(100, len(tokens) * 100 / (55 if category == "Technical" else 65))
    markers = (
        r"\b(situation|context|when|first)\b",
        r"\b(action|i (built|did|changed|checked|asked)|then|because)\b",
        r"\b(result|outcome|therefore|verify|measured|learned|test)\b",
    )
    structure = sum(bool(re.search(pattern, normalized)) for pattern in markers) * 100 / len(markers)
    semantic = semantic_similarity(answer, exemplar)
    scores = {"concept_coverage": len(matched) * 100 / len(concepts) if concepts else None,
              "completeness": completeness, "structure": structure,
              "semantic": semantic * 100 if semantic is not None else None}
    overall, weights = combine(scores, {"concept_coverage": 55, "completeness": 15, "structure": 15, "semantic": 15})
    tips = []
    if missing:
        tips.append("Review the rubric concepts that your answer did not mention.")
    if completeness < 85:
        tips.append("Expand your reasoning with a concrete example and an observable result.")
    if structure < 67:
        tips.append("Connect the context, your action and the outcome in that order.")
    return {"overall": overall, "scores": {key: round(value, 1) if value is not None else None for key, value in scores.items()},
            "weights": weights, "matched": matched, "missing": missing, "tips": tips,
            "assessment": "Heuristic rubric feedback. Concept coverage, completeness and structure estimate aspects of correctness and clarity."}
