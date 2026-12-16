"""Semantic matching helper using NumPy cosine similarity."""

import json
import sys
import numpy as np


def cosine_similarity(vec_a: np.ndarray, vec_b: np.ndarray) -> float:
    denom = float(np.linalg.norm(vec_a) * np.linalg.norm(vec_b))
    if denom == 0.0:
        return 0.0
    return float(np.dot(vec_a, vec_b) / denom)


def rank_candidates(query_embedding: list[float], candidates: list[dict]) -> list[dict]:
    query_vec = np.asarray(query_embedding, dtype=np.float64)
    results = []
    for item in candidates:
        cand_vec = np.asarray(item["embedding"], dtype=np.float64)
        sim = cosine_similarity(query_vec, cand_vec)
        clamped = max(0.0, min(1.0, sim))
        results.append(
            {
                "id": item["id"],
                "similarity": round(sim, 4),
                "matchPercent": int(round(clamped * 100)),
            }
        )
    results.sort(key=lambda r: r["similarity"], reverse=True)
    return results


if __name__ == "__main__":
    payload = json.loads(sys.stdin.read())
    ranked = rank_candidates(payload["queryEmbedding"], payload["candidates"])
    print(json.dumps(ranked))
