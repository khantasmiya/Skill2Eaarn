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
    if query_vec.ndim != 1 or query_vec.size == 0 or not np.all(np.isfinite(query_vec)):
        raise ValueError("Query embedding must be a non-empty 1D finite numeric vector.")

    results = []
    for item in candidates:
        cand_vec = np.asarray(item["embedding"], dtype=np.float64)
        if (
            cand_vec.ndim != 1
            or cand_vec.shape != query_vec.shape
            or not np.all(np.isfinite(cand_vec))
        ):
            raise ValueError(
                f"Embedding dimension mismatch for candidate '{item.get('id', 'unknown')}': "
                f"expected {query_vec.shape}, received {cand_vec.shape}."
            )
        sim = cosine_similarity(query_vec, cand_vec)
        results.append(
            {
                "id": item["id"],
                "similarity": round(sim, 4),
            }
        )
    results.sort(key=lambda r: r["similarity"], reverse=True)
    return results


if __name__ == "__main__":
    payload = json.loads(sys.stdin.read())
    ranked = rank_candidates(payload["queryEmbedding"], payload["candidates"])
    print(json.dumps(ranked))
