# Skill2Earn 3.0 — Evaluation Report

## 1. Evaluation Overview

Skill2Earn 3.0 uses BharatGen Param 2 Embedding (`param2-embedding`) to match user skill queries with available opportunities.

Matching is ranked using cosine similarity calculated with NumPy. No other AI model, embedding model, or reranker is used.

## 2. Test Queries

The following queries are intended for testing:

1. I can design posters using Canva.
2. I know video editing and can edit short videos.
3. I can teach Biology to school students.
4. I am good at typing and document formatting.
5. I can create PowerPoint presentations.

## 3. Test Results

Run each query in the live application and record the actual top result.

| Test query | Actual top match | Cosine score | Relevant? |
|---|---|---|---|
| Canva poster design | To be tested | To be recorded | To be checked |
| Video editing | To be tested | To be recorded | To be checked |
| Biology tutoring | To be tested | To be recorded | To be checked |
| Typing and documentation | To be tested | To be recorded | To be checked |
| PowerPoint presentations | To be tested | To be recorded | To be checked |

## 4. Evaluation Method

- Submit each query through SmartMatch.
- Record the actual top matching opportunity and displayed cosine score.
- Manually check whether the result is relevant to the query.
- Do not interpret cosine similarity as accuracy or confidence.

## 5. Limitations

- Results depend on the available opportunity dataset.
- Demo opportunities are illustrative and are not verified job listings.
- Evaluation results represent the tested queries only.
- Matching quality may vary with query wording and available opportunities.

## 6. Technology Compliance

- AI model: BharatGen Param 2 Embedding only.
- Ranking: NumPy cosine similarity.
- No LLMs, alternative embedding models, or rerankers.
- No fabricated evaluation scores or accuracy claims.
