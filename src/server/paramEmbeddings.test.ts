import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import {
  generateParamEmbedding,
  MAX_TEXT_LENGTH,
  NumpyUnavailableError,
  PARAM_EMBEDDING_MODEL,
  PARAM_EMBEDDINGS_ENDPOINT,
  rankWithNumpy,
  validateRankingVectors,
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

test('validateRankingVectors rejects empty, non-finite, and dimension-mismatched vectors', () => {
  assert.throws(() => validateRankingVectors([], []), /non-empty array/i);
  assert.throws(
    () =>
      validateRankingVectors([1, Number.NaN, 0], [{ id: 'a', embedding: [1, 0, 0] }]),
    /finite numbers/i
  );
  assert.throws(
    () =>
      validateRankingVectors([1, 0, 0], [{ id: 'bad', embedding: [1, Number.POSITIVE_INFINITY, 0] }]),
    /non-finite/i
  );
  assert.throws(
    () =>
      validateRankingVectors([1, 0, 0], [{ id: 'bad', embedding: [1, 0] }]),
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

test('API routes enforce input validation, unconfigured handling, NumPy 503 error, and Param 2 matching', async () => {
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
      similarityEngine: null;
      results: unknown[];
    };
    assert.equal(matchJson.configured, false);
    assert.equal(matchJson.similarityEngine, null);
    assert.deepEqual(matchJson.results, []);
  });

  // NumPy unavailable returns HTTP 503 with similarityEngine: null (no JS fallback)
  await withTestServer(
    {
      getApiKey: () => 'test-secret-key',
      fetchImpl: mockFetch,
      rankImpl: async () => {
        throw new NumpyUnavailableError(
          'NumPy cosine similarity engine is unavailable in this runtime.'
        );
      },
    },
    async (baseUrl) => {
      const matchRes = await fetch(`${baseUrl}/api/match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryText: 'TypeScript Engineer',
          candidates: [{ id: 'opp-ts', text: 'TypeScript Dashboard' }],
        }),
      });
      assert.equal(matchRes.status, 503);
      const errBody = (await matchRes.json()) as {
        error: string;
        similarityEngine: null;
      };
      assert.match(errBody.error, /NumPy/i);
      assert.equal(errBody.similarityEngine, null);
    }
  );

  // Inconsistent upstream dimensions rejected with HTTP 502 before ranking
  await withTestServer(
    {
      getApiKey: () => 'test-secret-key',
      fetchImpl: (async (_url: string | URL | Request, init?: RequestInit) => {
        const parsed = JSON.parse(String(init?.body ?? '{}')) as { input: string };
        const embedding = parsed.input.includes('TypeScript')
          ? [1, 0, 0]
          : [0, 1];
        return new Response(
          JSON.stringify({ data: [{ embedding, index: 0 }], model: 'param2-embedding' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as typeof fetch,
      rankImpl: async () => {
        throw new Error('rankImpl should not be called on dimension mismatch');
      },
    },
    async (baseUrl) => {
      const mismatchRes = await fetch(`${baseUrl}/api/match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryText: 'TypeScript Engineer',
          candidates: [{ id: 'opp-design', text: 'Visual Branding' }],
        }),
      });
      assert.equal(mismatchRes.status, 502);
      const errBody = (await mismatchRes.json()) as {
        error: string;
        similarityEngine: null;
      };
      assert.match(errBody.error, /dimension mismatch/i);
      assert.equal(errBody.similarityEngine, null);
    }
  );

  // Configured key + validation + NumPy matching behavior (no matchPercent)
  await withTestServer(
    {
      getApiKey: () => 'test-secret-key',
      fetchImpl: mockFetch,
      rankImpl: async (_query, candidates) => ({
        similarityEngine: 'numpy',
        results: [
          { id: candidates[1].id, similarity: 1 },
          { id: candidates[0].id, similarity: 0 },
        ],
      }),
    },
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
        queryText: string;
        embeddingDimension: number;
        similarityEngine: string;
        results: Array<{ id: string; similarity: number }>;
      };
      assert.equal(body.configured, true);
      assert.equal(body.model, 'param2-embedding');
      assert.equal(body.queryText, 'TypeScript Engineer');
      assert.equal(body.embeddingDimension, 3);
      assert.equal(body.similarityEngine, 'numpy');
      assert.equal(body.results[0].id, 'opp-ts');
      assert.equal(body.results[0].similarity, 1);
      assert.equal('matchPercent' in body.results[0], false);
      assert.equal(body.results[1].id, 'opp-design');
      assert.equal(body.results[1].similarity, 0);
      assert.equal('matchPercent' in body.results[1], false);
    }
  );
});

test('rankWithNumpy pipes 4096-dim vectors to Python script cleanly and throws NumpyUnavailableError when numpy is missing', async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 's2e-numpy-test-'));
  const stubSuccessScript = path.join(tempDir, 'stub_rank.py');
  const stubMissingNumpyScript = path.join(tempDir, 'missing_numpy.py');

  try {
    await fs.writeFile(
      stubSuccessScript,
      [
        'import json, sys',
        'payload = json.loads(sys.stdin.read())',
        'out = [{"id": c["id"], "similarity": 0.9 if c["id"] == "cand-3" else 0.1} for c in payload["candidates"]]',
        'out.sort(key=lambda r: r["similarity"], reverse=True)',
        'print(json.dumps(out))',
      ].join('\n'),
      'utf8'
    );

    await fs.writeFile(
      stubMissingNumpyScript,
      'import nonexistent_numpy_module_xyz\n',
      'utf8'
    );

    const dim = 4096;
    const query = Array.from({ length: dim }, (_, i) => (i === 0 ? 1 : 0.01));
    const candidates = Array.from({ length: 6 }, (_, idx) => ({
      id: `cand-${idx}`,
      embedding: Array.from({ length: dim }, (_, i) =>
        i === 0 ? (idx === 3 ? 1 : 0.1) : 0.01
      ),
    }));

    const { results, similarityEngine } = await rankWithNumpy(
      query,
      candidates,
      stubSuccessScript
    );
    assert.equal(similarityEngine, 'numpy');
    assert.equal(results.length, 6);
    assert.equal(results[0].id, 'cand-3');

    await assert.rejects(
      () => rankWithNumpy(query, candidates, stubMissingNumpyScript),
      (err: unknown) => err instanceof NumpyUnavailableError
    );
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test('rankWithNumpy executes real scripts/cosine_similarity.py using NumPy', async () => {
  const { results, similarityEngine } = await rankWithNumpy(
    [1, 0, 0],
    [
      { id: 'orthogonal', embedding: [0, 1, 0] },
      { id: 'aligned', embedding: [2, 0, 0] },
      { id: 'opposite', embedding: [-1, 0, 0] },
    ]
  );

  assert.equal(similarityEngine, 'numpy');
  assert.deepEqual(
    results.map((r) => r.id),
    ['aligned', 'orthogonal', 'opposite']
  );
  assert.ok(Math.abs(results[0].similarity - 1) < 1e-6);
  assert.ok(Math.abs(results[1].similarity - 0) < 1e-6);
  assert.ok(Math.abs(results[2].similarity - -1) < 1e-6);
});

