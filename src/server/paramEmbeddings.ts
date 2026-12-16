import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PARAM_EMBEDDINGS_ENDPOINT =
  'https://api-3cf4b59f.bharatgen.com/v1/embeddings';
export const PARAM_EMBEDDING_MODEL = 'param2-embedding';
export const MAX_TEXT_LENGTH = 4000;
export const MAX_CANDIDATES = 30;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const NUMPY_SCRIPT_PATH = path.resolve(
  __dirname,
  '../../scripts/cosine_similarity.py'
);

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

export type SimilarityEngine = 'numpy' | 'float64-cosine';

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
  if (trimmed.length > MAX_TEXT_LENGTH) {
    throw new Error(
      `Embedding input exceeds maximum length of ${MAX_TEXT_LENGTH} characters.`
    );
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
    signal: AbortSignal.timeout(30000),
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
  if (
    !Array.isArray(vector) ||
    vector.length === 0 ||
    !vector.every((v) => typeof v === 'number' && Number.isFinite(v))
  ) {
    throw new Error(
      'Param 2 response did not include a valid numeric embedding vector.'
    );
  }
  return vector;
}

export async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  const workerCount = Math.max(1, Math.min(concurrency, items.length));

  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (true) {
        const current = nextIndex;
        nextIndex += 1;
        if (current >= items.length) {
          return;
        }
        results[current] = await worker(items[current], current);
      }
    })
  );

  return results;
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
  if (queryEmbedding.length === 0) {
    throw new Error('Query embedding vector cannot be empty.');
  }

  return candidates
    .map((candidate) => {
      if (candidate.embedding.length !== queryEmbedding.length) {
        throw new Error(
          `Embedding dimension mismatch for candidate "${candidate.id}": expected ${queryEmbedding.length}, received ${candidate.embedding.length}.`
        );
      }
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

/**
 * Executes scripts/cosine_similarity.py with NumPy when Python+NumPy is installed;
 * falls back to exact IEEE-754 Float64Array cosine similarity if NumPy is unavailable.
 */
export async function rankWithNumpyOrFallback(
  queryEmbedding: number[],
  candidates: Array<{ id: string; embedding: number[] }>,
  scriptPath: string = NUMPY_SCRIPT_PATH
): Promise<{ results: RankedMatchResult[]; similarityEngine: SimilarityEngine }> {
  // Validate dimensions first so both engines behave identically on invalid input.
  const fallbackResults = rankByCosineSimilarity(queryEmbedding, candidates);

  try {
    const numpyResults = await new Promise<RankedMatchResult[]>(
      (resolve, reject) => {
        const child = spawn('python3', [scriptPath], {
          stdio: ['pipe', 'pipe', 'pipe'],
          shell: false,
        });

        let stdout = '';
        let stderr = '';
        const timer = setTimeout(() => {
          child.kill('SIGKILL');
          reject(new Error('NumPy ranking timed out'));
        }, 5000);

        child.stdout.on('data', (chunk) => {
          stdout += String(chunk);
        });
        child.stderr.on('data', (chunk) => {
          stderr += String(chunk);
        });
        child.on('error', (err) => {
          clearTimeout(timer);
          reject(err);
        });
        child.stdin.on('error', (err) => {
          clearTimeout(timer);
          reject(err);
        });
        child.on('close', (code) => {
          clearTimeout(timer);
          if (code !== 0) {
            reject(new Error(stderr || `Python exited with code ${code}`));
            return;
          }
          try {
            const parsed = JSON.parse(stdout) as RankedMatchResult[];
            if (!Array.isArray(parsed)) {
              reject(new Error('Invalid NumPy output format'));
              return;
            }
            resolve(parsed);
          } catch (parseErr) {
            reject(parseErr);
          }
        });

        child.stdin.write(JSON.stringify({ queryEmbedding, candidates }));
        child.stdin.end();
      }
    );

    return { results: numpyResults, similarityEngine: 'numpy' };
  } catch {
    return { results: fallbackResults, similarityEngine: 'float64-cosine' };
  }
}
