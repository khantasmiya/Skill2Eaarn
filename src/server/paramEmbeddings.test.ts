import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import type { AddressInfo } from 'node:net';
import {
  cosineSimilarity,
  generateParamEmbedding,
  MAX_TEXT_LENGTH,
  PARAM_EMBEDDING_MODEL,
  PARAM_EMBEDDINGS_ENDPOINT,
  rankByCosineSimilarity,
  rankWithNumpyOrFallback,
} from './paramEmbeddings.ts';
import { createApiRouter } from './apiRouter.ts';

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

test('generateParamEmbedding rejects empty, oversized, or non-200 responses', async () => {
  await assert.rejects(
    () => generateParamEmbedding('   ', 'key'),
    /cannot be empty/i
  );

  await assert.rejects(
    () => generateParamEmbedding('a'.repeat(MAX_TEXT_LENGTH + 1), 'key'),
    /maximum length/i
  );

  const errorFetch = (async () =>
    new Response('Unauthorized', { status: 401 })) as typeof fetch;

  await assert.rejects(
    () => generateParamEmbedding('hello', 'bad-key', errorFetch),
    /status 401/i
  );
});

test('cosineSimilarity computes exact similarity scores', () => {
  assert.equal(Number(cosineSimilarity([1, 0, 0], [1, 0, 0]).toFixed(4)), 1);
  assert.equal(Number(cosineSimilarity([1, 0, 0], [0, 1, 0]).toFixed(4)), 0);
  const score = cosineSimilarity([1, 2, 3], [2, 4, 6]);
  assert.equal(Number(score.toFixed(4)), 1);
  assert.equal(cosineSimilarity([1, 2], [1, 2, 3]), 0);
});

test('rankByCosineSimilarity sorts candidates descending and rejects dimension mismatches', () => {
  const ranked = rankByCosineSimilarity(
    [1, 0, 0],
    [
      { id: 'low', embedding: [0, 1, 0] },
      { id: 'high', embedding: [0.9, 0.1, 0] },
    ]
  );
  assert.equal(ranked[0].id, 'high');
  assert.equal(ranked[1].id, 'low');

  assert.throws(
    () =>
      rankByCosineSimilarity([1, 0, 0], [{ id: 'bad', embedding: [1, 0] }]),
    /dimension mismatch/i
  );
});

async function withTestServer(
  deps: Parameters<typeof createApiRouter>[0],
  run: (baseUrl: string) => Promise<void>
) {
  const app = express();
  app.use('/api', createApiRouter(deps));
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

test('API routes enforce input validation, unconfigured handling, and Param 2 matching', async () => {
  const mockFetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    const parsed = JSON.parse(String(init?.body ?? '{}')) as { input: string };
    const embedding = parsed.input.includes('TypeScript')
      ? [1, 0, 0]
      : [0, 1, 0];
    return new Response(
      JSON.stringify({ data: [{ embedding, index: 0 }], model: 'param2-embedding' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  // Unconfigured key behavior
  await withTestServer({ getApiKey: () => undefined }, async (baseUrl) => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.deepEqual(await healthRes.json(), {
      ok: true,
      paramConfigured: false,
      model: 'param2-embedding',
    });

    const embRes = await fetch(`${baseUrl}/api/embeddings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: 'hello' }),
    });
    assert.equal(embRes.status, 503);

    const matchRes = await fetch(`${baseUrl}/api/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        queryText: 'TypeScript',
        candidates: [{ id: 'opp-1', text: 'Frontend' }],
      }),
    });
    assert.equal(matchRes.status, 200);
    const matchJson = (await matchRes.json()) as {
      configured: boolean;
      results: unknown[];
    };
    assert.equal(matchJson.configured, false);
    assert.deepEqual(matchJson.results, []);
  });

  // Configured key + validation + matching behavior
  await withTestServer(
    { getApiKey: () => 'test-secret-key', fetchImpl: mockFetch },
    async (baseUrl) => {
      const badJsonRes = await fetch(`${baseUrl}/api/match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{invalid-json',
      });
      assert.equal(badJsonRes.status, 400);

      const emptyRes = await fetch(`${baseUrl}/api/embeddings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: '' }),
      });
      assert.equal(emptyRes.status, 400);

      const matchRes = await fetch(`${baseUrl}/api/match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryText: 'TypeScript Engineer',
          candidates: [
            { id: 'opp-design', text: 'Visual Branding' },
            { id: 'opp-ts', text: 'TypeScript Dashboard' },
          ],
        }),
      });
      assert.equal(matchRes.status, 200);
      const body = (await matchRes.json()) as {
        configured: boolean;
        model: string;
        results: Array<{ id: string; matchPercent: number }>;
      };
      assert.equal(body.configured, true);
      assert.equal(body.model, 'param2-embedding');
      assert.equal(body.results[0].id, 'opp-ts');
      assert.equal(body.results[0].matchPercent, 100);
      assert.equal(body.results[1].id, 'opp-design');
      assert.equal(body.results[1].matchPercent, 0);
    }
  );
});

test('rankWithNumpyOrFallback handles large high-dimensional vectors cleanly without EPIPE crash', async () => {
  const dim = 4096;
  const query = Array.from({ length: dim }, (_, i) => (i === 0 ? 1 : 0.01));
  const candidates = Array.from({ length: 6 }, (_, idx) => ({
    id: `cand-${idx}`,
    embedding: Array.from({ length: dim }, (_, i) =>
      i === 0 ? (idx === 3 ? 1 : 0.1) : 0.01
    ),
  }));

  const { results, similarityEngine } = await rankWithNumpyOrFallback(
    query,
    candidates
  );
  assert.ok(
    similarityEngine === 'numpy' || similarityEngine === 'float64-cosine'
  );
  assert.equal(results.length, 6);
  assert.equal(results[0].id, 'cand-3');
});
