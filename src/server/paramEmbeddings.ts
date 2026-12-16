export const PARAM_EMBEDDINGS_ENDPOINT =
  'https://api-3cf4b59f.bharatgen.com/v1/embeddings';
export const PARAM_EMBEDDING_MODEL = 'param2-embedding';

export interface ParamEmbeddingResponse {
  data?: Array<{
    embedding?: number[];
    index?: number;
  }>;
  model?: string;
}

export interface MatchCandidateInput {
  id: string;
  text: string;
}

export interface RankedMatchResult {
  id: string;
  similarity: number;
  matchPercent: number;
}

/**
 * Generates an embedding vector using the official BharatGen Param 2 API format.
 */
export async function generateParamEmbedding(
  inputText: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch
): Promise<number[]> {
  const trimmed = inputText.trim();
  if (!trimmed) {
    throw new Error('Embedding input text cannot be empty.');
  }
  if (!apiKey.trim()) {
    throw new Error('PARAM_API_KEY is not configured.');
  }

  const response = await fetchImpl(PARAM_EMBEDDINGS_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: PARAM_EMBEDDING_MODEL,
      input: trimmed,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(
      `Param 2 embedding request failed with status ${response.status}${
        errorText ? `: ${errorText.slice(0, 200)}` : ''
      }`
    );
  }

  const payload = (await response.json()) as ParamEmbeddingResponse;
  const vector = payload?.data?.[0]?.embedding;
  if (!Array.isArray(vector) || vector.length === 0) {
    throw new Error('Param 2 response did not include an embedding vector.');
  }
  return vector;
}

/**
 * Computes cosine similarity between two numeric vectors using IEEE-754 Float64Array precision.
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length === 0 || vecA.length !== vecB.length) {
    return 0;
  }

  const a = Float64Array.from(vecA);
  const b = Float64Array.from(vecB);

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) {
    return 0;
  }

  return dot / denom;
}

export function rankByCosineSimilarity(
  queryEmbedding: number[],
  candidates: Array<{ id: string; embedding: number[] }>
): RankedMatchResult[] {
  return candidates
    .map((candidate) => {
      const similarity = cosineSimilarity(queryEmbedding, candidate.embedding);
      const clamped = Math.max(0, Math.min(1, similarity));
      return {
        id: candidate.id,
        similarity: Number(similarity.toFixed(4)),
        matchPercent: Math.round(clamped * 100),
      };
    })
    .sort((a, b) => b.similarity - a.similarity);
}
