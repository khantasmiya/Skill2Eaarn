import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  generateParamEmbedding,
  MatchCandidateInput,
  rankByCosineSimilarity,
} from './src/server/paramEmbeddings.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '256kb' }));

app.get('/api/health', (_req, res) => {
  const paramConfigured = Boolean(process.env.PARAM_API_KEY?.trim());
  res.json({ ok: true, paramConfigured });
});

app.post('/api/embeddings', async (req, res) => {
  const apiKey = process.env.PARAM_API_KEY?.trim();
  if (!apiKey) {
    res.status(503).json({
      error: 'PARAM_API_KEY is not configured in server environment secrets.',
      configured: false,
    });
    return;
  }

  const input = req.body?.input;
  if (typeof input !== 'string' || !input.trim() || input.length > 4000) {
    res.status(400).json({
      error: 'Invalid input: expected a non-empty string up to 4000 characters.',
    });
    return;
  }

  try {
    const embedding = await generateParamEmbedding(input, apiKey);
    res.json({
      model: 'param2-embedding',
      dimensions: embedding.length,
      embedding,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to generate embedding.';
    res.status(502).json({ error: message });
  }
});

app.post('/api/match', async (req, res) => {
  const queryText = req.body?.queryText;
  const rawCandidates = req.body?.candidates;

  if (
    typeof queryText !== 'string' ||
    !queryText.trim() ||
    queryText.length > 4000
  ) {
    res.status(400).json({
      error:
        'Invalid queryText: expected a non-empty string up to 4000 characters.',
    });
    return;
  }

  if (
    !Array.isArray(rawCandidates) ||
    rawCandidates.length === 0 ||
    rawCandidates.length > 30
  ) {
    res.status(400).json({
      error: 'Invalid candidates: expected an array of 1 to 30 items.',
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
      item.text.length > 4000
    ) {
      res.status(400).json({
        error: 'Each candidate must include non-empty id and text strings.',
      });
      return;
    }
    candidates.push({ id: item.id.trim(), text: item.text.trim() });
  }

  const apiKey = process.env.PARAM_API_KEY?.trim();
  if (!apiKey) {
    res.json({
      configured: false,
      results: [],
      message:
        'Configure PARAM_API_KEY in server secrets to run live BharatGen Param 2 semantic matching.',
    });
    return;
  }

  try {
    const [queryEmbedding, ...candidateEmbeddings] = await Promise.all([
      generateParamEmbedding(queryText, apiKey),
      ...candidates.map((c) => generateParamEmbedding(c.text, apiKey)),
    ]);

    const results = rankByCosineSimilarity(
      queryEmbedding,
      candidates.map((c, idx) => ({
        id: c.id,
        embedding: candidateEmbeddings[idx],
      }))
    );

    res.json({
      configured: true,
      model: 'param2-embedding',
      results,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Semantic matching failed.';
    res.status(502).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Production build not found.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Skill2Earn 3.0 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
