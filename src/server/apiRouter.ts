import express from 'express';
import type { NextFunction, Request, Response, Router } from 'express';
import {
  generateParamEmbedding,
  mapWithConcurrency,
  MAX_CANDIDATES,
  MAX_TEXT_LENGTH,
  NumpyUnavailableError,
  PARAM_EMBEDDING_MODEL,
  rankWithNumpy,
  validateRankingVectors,
} from './paramEmbeddings.ts';
import type {
  MatchCandidateInput,
  RankedMatchResult,
  SimilarityEngine,
} from './paramEmbeddings.ts';

export interface ApiRouterDeps {
  getApiKey?: () => string | undefined;
  fetchImpl?: typeof fetch;
  rankImpl?: (
    queryEmbedding: number[],
    candidates: Array<{ id: string; embedding: number[] }>
  ) => Promise<{ results: RankedMatchResult[]; similarityEngine: SimilarityEngine }>;
}

const MAX_CACHE_ENTRIES = 200;

export function createApiRouter(deps: ApiRouterDeps = {}): Router {
  const router = express.Router();
  const getApiKey = deps.getApiKey ?? (() => process.env.PARAM_API_KEY);
  const fetchImpl = deps.fetchImpl ?? fetch;
  const rankImpl = deps.rankImpl ?? rankWithNumpy;
  const embeddingCache = new Map<string, number[]>();

  const getCachedOrGenerateEmbedding = async (
    text: string,
    apiKey: string
  ): Promise<number[]> => {
    const key = text.trim();
    const cached = !deps.fetchImpl ? embeddingCache.get(key) : undefined;
    if (cached) {
      return cached;
    }
    const vector = await generateParamEmbedding(key, apiKey, fetchImpl);
    if (!deps.fetchImpl) {
      if (embeddingCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = embeddingCache.keys().next().value;
        if (oldestKey !== undefined) {
          embeddingCache.delete(oldestKey);
        }
      }
      embeddingCache.set(key, vector);
    }
    return vector;
  };

  router.use(express.json({ limit: '256kb' }));

  // Handle malformed JSON cleanly with 400 JSON instead of HTML stack traces
  router.use(
    (err: unknown, _req: Request, res: Response, next: NextFunction) => {
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({ error: 'Malformed JSON request body.' });
        return;
      }
      next(err);
    }
  );

  router.get('/health', (_req, res) => {
    const paramConfigured = Boolean(getApiKey()?.trim());
    res.json({ ok: true, paramConfigured, model: PARAM_EMBEDDING_MODEL });
  });

  router.post('/embeddings', async (req, res) => {
    const input = req.body?.input;
    if (
      typeof input !== 'string' ||
      !input.trim() ||
      input.trim().length > MAX_TEXT_LENGTH
    ) {
      res.status(400).json({
        error: `Invalid input: expected a non-empty string up to ${MAX_TEXT_LENGTH} characters.`,
      });
      return;
    }

    const apiKey = getApiKey()?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'PARAM_API_KEY is not configured in server environment secrets.',
        configured: false,
      });
      return;
    }

    try {
      const embedding = await getCachedOrGenerateEmbedding(input, apiKey);
      res.json({
        model: PARAM_EMBEDDING_MODEL,
        dimensions: embedding.length,
        embedding,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate embedding.';
      res.status(502).json({ error: message });
    }
  });

  router.post('/match', async (req, res) => {
    const queryText = req.body?.queryText;
    const rawCandidates = req.body?.candidates;

    if (
      typeof queryText !== 'string' ||
      !queryText.trim() ||
      queryText.trim().length > MAX_TEXT_LENGTH
    ) {
      res.status(400).json({
        error: `Invalid queryText: expected a non-empty string up to ${MAX_TEXT_LENGTH} characters.`,
      });
      return;
    }

    if (
      !Array.isArray(rawCandidates) ||
      rawCandidates.length === 0 ||
      rawCandidates.length > MAX_CANDIDATES
    ) {
      res.status(400).json({
        error: `Invalid candidates: expected an array of 1 to ${MAX_CANDIDATES} items.`,
      });
      return;
    }

    const candidates: MatchCandidateInput[] = [];
    for (const item of rawCandidates) {
      if (
        !item ||
        typeof item.id !== 'string' ||
        !item.id.trim() ||
        typeof item.text !== 'string' ||
        !item.text.trim() ||
        item.text.trim().length > MAX_TEXT_LENGTH
      ) {
        res.status(400).json({
          error: `Each candidate must include non-empty id and text strings up to ${MAX_TEXT_LENGTH} characters.`,
        });
        return;
      }
      candidates.push({ id: item.id.trim(), text: item.text.trim() });
    }

    const apiKey = getApiKey()?.trim();
    if (!apiKey) {
      res.json({
        configured: false,
        model: PARAM_EMBEDDING_MODEL,
        similarityEngine: null,
        results: [],
        message:
          'Configure PARAM_API_KEY in server secrets to run live BharatGen Param 2 semantic matching.',
      });
      return;
    }

    try {
      const allTexts = [queryText.trim(), ...candidates.map((c) => c.text)];
      const vectors = await mapWithConcurrency(allTexts, 4, (text) =>
        getCachedOrGenerateEmbedding(text, apiKey)
      );
      const [queryEmbedding, ...candidateEmbeddings] = vectors;

      const mappedCandidates = candidates.map((c, idx) => ({
        id: c.id,
        embedding: candidateEmbeddings[idx],
      }));
      validateRankingVectors(queryEmbedding, mappedCandidates);

      const { results, similarityEngine } = await rankImpl(
        queryEmbedding,
        mappedCandidates
      );

      res.json({
        configured: true,
        model: PARAM_EMBEDDING_MODEL,
        queryText: queryText.trim(),
        embeddingDimension: queryEmbedding.length,
        similarityEngine,
        results,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Semantic matching failed.';
      if (err instanceof NumpyUnavailableError) {
        res.status(503).json({
          error: message,
          configured: true,
          model: PARAM_EMBEDDING_MODEL,
          similarityEngine: null,
        });
        return;
      }
      res.status(502).json({
        error: message,
        similarityEngine: null,
      });
    }
  });

  return router;
}
