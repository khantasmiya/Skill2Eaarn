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
}

export type SimilarityEngine = 'numpy';

export class NumpyUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NumpyUnavailableError';
  }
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

export function validateRankingVectors(
  queryEmbedding: number[],
  candidates: Array<{ id: string; embedding: number[] }>
): void {
  if (
    !Array.isArray(queryEmbedding) ||
    queryEmbedding.length === 0 ||
    !queryEmbedding.every((v) => typeof v === 'number' && Number.isFinite(v))
  ) {
    throw new Error(
      'Query embedding vector must be a non-empty array of finite numbers.'
    );
  }
  for (const candidate of candidates) {
    if (
      !Array.isArray(candidate.embedding) ||
      !candidate.embedding.every(
        (v) => typeof v === 'number' && Number.isFinite(v)
      )
    ) {
      throw new Error(
        `Embedding vector for candidate "${candidate.id}" contains invalid or non-finite values.`
      );
    }
    if (candidate.embedding.length !== queryEmbedding.length) {
      throw new Error(
        `Embedding dimension mismatch for candidate "${candidate.id}": expected ${queryEmbedding.length}, received ${candidate.embedding.length}.`
      );
    }
  }
}

/**
 * Ranks embeddings strictly via Python NumPy (scripts/cosine_similarity.py).
 * Never falls back to JavaScript cosine math if NumPy is unavailable.
 */
export async function rankWithNumpy(
  queryEmbedding: number[],
  candidates: Array<{ id: string; embedding: number[] }>,
  scriptPath: string = NUMPY_SCRIPT_PATH
): Promise<{ results: RankedMatchResult[]; similarityEngine: 'numpy' }> {
  validateRankingVectors(queryEmbedding, candidates);

  const numpyResults = await new Promise<RankedMatchResult[]>(
    (resolve, reject) => {
      const child = spawn('python3', [scriptPath], {
        stdio: ['pipe', 'pipe', 'pipe'],
        shell: false,
      });

      let stdout = '';
      let stderr = '';
      let settled = false;
      const fail = (err: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      };

      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        fail(new Error('NumPy cosine similarity ranking timed out.'));
      }, 5000);

      child.stdout.on('data', (chunk) => {
        stdout += String(chunk);
      });
      child.stderr.on('data', (chunk) => {
        stderr += String(chunk);
      });
      child.on('error', (err) => {
        fail(
          new NumpyUnavailableError(
            `NumPy cosine similarity engine could not start python3: ${err.message}`
          )
        );
      });
      child.stdin.on('error', () => {
        // Handled on process close/error when Python exits early (e.g. missing numpy)
      });
      child.on('close', (code) => {
        if (settled) return;
        clearTimeout(timer);
        if (code !== 0) {
          const detail = stderr.trim() || `Python exited with code ${code}`;
          if (
            detail.includes("No module named 'numpy'") ||
            detail.includes('ModuleNotFoundError')
          ) {
            settled = true;
            reject(
              new NumpyUnavailableError(
                'NumPy cosine similarity engine is unavailable in this runtime (Python 3 with numpy>=1.26.0 is required). Install requirements.txt to run SmartMatch.'
              )
            );
            return;
          }
          settled = true;
          reject(new Error(`NumPy ranking failed: ${detail.slice(0, 240)}`));
          return;
        }
        try {
          const parsed = JSON.parse(stdout) as RankedMatchResult[];
          if (
            !Array.isArray(parsed) ||
            parsed.length !== candidates.length ||
            !parsed.every(
              (item) =>
                item &&
                typeof item.id === 'string' &&
                typeof item.similarity === 'number' &&
                Number.isFinite(item.similarity)
            )
          ) {
            settled = true;
            reject(
              new Error('NumPy ranking script returned an invalid payload.')
            );
            return;
          }
          settled = true;
          resolve(parsed);
        } catch (parseErr) {
          settled = true;
          reject(
            new Error(
              `Failed to parse NumPy ranking output: ${
                parseErr instanceof Error ? parseErr.message : 'invalid JSON'
              }`
            )
          );
        }
      });

      child.stdin.write(JSON.stringify({ queryEmbedding, candidates }));
      child.stdin.end();
    }
  );

  return { results: numpyResults, similarityEngine: 'numpy' };
}
