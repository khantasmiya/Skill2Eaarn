import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cosineSimilarity,
  generateParamEmbedding,
  PARAM_EMBEDDING_MODEL,
  PARAM_EMBEDDINGS_ENDPOINT,
  rankByCosineSimilarity,
} from './paramEmbeddings.ts';

test('generateParamEmbedding sends official BharatGen Param 2 request format', async () => {
  let capturedUrl = '';
  let capturedHeaders: Record<string, string> = {};
  let capturedBody = '';

  const mockFetch = (async (url: string | URL | Request, init?: RequestInit) => {
    capturedUrl = String(url);
    capturedHeaders = (init?.headers as Record<string, string>) ?? {};
    capturedBody = String(init?.body ?? '');
    return new Response(
      JSON.stringify({
        data: [{ embedding: [0.5, 0.5, 0.7071], index: 0 }],
        model: 'param2-embedding',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  const vector = await generateParamEmbedding(
    'TypeScript React Developer',
    'secret-param-key',
    mockFetch
  );

  assert.equal(capturedUrl, PARAM_EMBEDDINGS_ENDPOINT);
  assert.equal(capturedHeaders['Authorization'], 'Bearer secret-param-key');
  assert.equal(capturedHeaders['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(capturedBody), {
    model: PARAM_EMBEDDING_MODEL,
    input: 'TypeScript React Developer',
  });
  assert.deepEqual(vector, [0.5, 0.5, 0.7071]);
});

test('cosineSimilarity computes exact similarity scores', () => {
  assert.equal(Number(cosineSimilarity([1, 0, 0], [1, 0, 0]).toFixed(4)), 1);
  assert.equal(Number(cosineSimilarity([1, 0, 0], [0, 1, 0]).toFixed(4)), 0);
  const score = cosineSimilarity([1, 2, 3], [2, 4, 6]);
  assert.equal(Number(score.toFixed(4)), 1);
});

test('rankByCosineSimilarity sorts candidates descending by similarity', () => {
  const ranked = rankByCosineSimilarity(
    [1, 0, 0],
    [
      { id: 'low', embedding: [0, 1, 0] },
      { id: 'high', embedding: [0.9, 0.1, 0] },
    ]
  );
  assert.equal(ranked[0].id, 'high');
  assert.equal(ranked[1].id, 'low');
});
