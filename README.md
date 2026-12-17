# Skill2Earn 3.0

Skill2Earn 3.0 is an India-focused skill-to-opportunity workspace and **SmartMatch** semantic ranking prototype powered exclusively by **BharatGen Param 2 Embeddings** (`param2-embedding`) and **cosine similarity**.

It is designed inclusively across coding, presentation & graphic design, video editing, teaching & mentoring, and fast typing/documentation for beginner, intermediate, and advanced skill levels using INR (`₹`) benchmarks.

> **Fictional Demo Data Disclosure:** All sample clients (e.g., *KhataFlow Ledger*, *PranaGrid Mobility*, *VidyaSetu Coaching*, *KalaCraft Academy*, *Nirmaan Skill Collective*), INR budgets, sprint milestones, learning tracks, portfolio case studies, and contributor profiles (`src/data/seedData.ts`) are fictional demo fixtures stored locally in browser state. There are **no** verified clients, real job postings, live earnings, guaranteed work, payment rails, or escrow contracts connected to this application.

---

## Architecture Overview

- **Frontend (React 19 + TypeScript + Tailwind CSS):** 8 responsive dark-mode pages (`Landing`, `Dashboard`, `Discover Opportunities` with SmartMatch, `Learning Studio`, `Portfolio`, `My Profile`, `Saved Opportunities`, and `Settings`) communicating with the backend via `/api/*`.
- **Backend (Express + Node.js 22 in `server.ts`, `src/server/apiRouter.ts`, `src/server/paramEmbeddings.ts`):** Reads `PARAM_API_KEY` solely from server environment variables (`process.env.PARAM_API_KEY`), validates payloads, invokes BharatGen's embeddings API, and delegates cosine ranking strictly to Python NumPy.
- **Similarity Engine (`scripts/cosine_similarity.py`, NumPy-Only):** Executes NumPy cosine similarity via `python3 scripts/cosine_similarity.py`. There is **no** JavaScript fallback ranking engine; `similarityEngine: "numpy"` is returned **only** when NumPy runs successfully. If Python or `numpy` is unavailable, `POST /api/match` returns HTTP `503` with `similarityEngine: null` and an explicit error message.

---

## AI Model, API Endpoint & Every Model Call

Skill2Earn 3.0 uses **one AI model only**: BharatGen `param2-embedding`. There are zero Gemini, OpenAI, GPT, Claude, Hugging Face, Sentence Transformer, LLM, or external AI reranker imports, calls, or fallbacks anywhere in the project.

### Official Endpoint & Request Contract

- **Endpoint:** `POST https://api-3cf4b59f.bharatgen.com/v1/embeddings`
- **Model ID:** `param2-embedding`
- **Headers:**
  ```http
  Authorization: Bearer ${PARAM_API_KEY}
  Content-Type: application/json
  ```
- **JSON Request Body:**
  ```json
  {
    "model": "param2-embedding",
    "input": "TEXT_TO_EMBED"
  }
  ```

### Where Model Calls Occur

1. **`POST /api/embeddings` (`src/server/apiRouter.ts` -> `generateParamEmbedding`):**
   - Validates `input` (non-empty string, max `4,000` characters).
   - Makes **1** `param2-embedding` call for `input` and returns `{ model: "param2-embedding", dimensions, embedding }`.
2. **`POST /api/match` (`src/server/apiRouter.ts` -> `generateParamEmbedding`):**
   - Triggered when the user clicks **Run SmartMatch** in `Discover Opportunities`.
   - Validates `queryText` (non-empty string, max `4,000` chars) and `candidates` (`1–30` `{ id, text }` items including title, category, skill level, location, summary, deliverables, and required skills, max `4,000` chars each).
   - Makes **1** `param2-embedding` call for the user's `queryText` and **1** `param2-embedding` call per uncached candidate opportunity brief (bounded concurrency `4`, 30s timeout per call, in-memory process vector cache up to `200` unique texts).
   - Ranks vectors exclusively via `scripts/cosine_similarity.py` (`numpy`), returning `{ configured: true, model: "param2-embedding", queryText, embeddingDimension, similarityEngine: "numpy", results }` with raw cosine similarity scores (`-1.0` to `1.0` rounded to 4 decimals) only when NumPy executes successfully. Returns HTTP `503` with `similarityEngine: null` if Python/NumPy is unavailable.
3. **`GET /api/health`:** Returns `{ ok: true, paramConfigured: boolean, model: "param2-embedding" }` without making an upstream model call.

### Ranking Method & Score Interpretation

Given query vector $\mathbf{q}$ and candidate vector $\mathbf{c}$ returned by `param2-embedding`:

$$\text{cosine\_similarity}(\mathbf{q}, \mathbf{c}) = \frac{\mathbf{q} \cdot \mathbf{c}}{\|\mathbf{q}\|_2 \, \|\mathbf{c}\|_2}$$

Candidates are sorted strictly in descending order of cosine similarity when `SmartMatch Cosine Similarity` sorting is active (and users can switch to manual INR budget, recency, or duration sorting while keeping raw cosine similarity scores displayed). Scores reflect geometric alignment between `param2-embedding` vectors and are **never** presented or interpreted as accuracy, confidence, or probability.

---

## Known Limitations

- **Python NumPy Requirement:** `requirements.txt` specifies `numpy>=1.26.0,<3.0.0` for `scripts/cosine_similarity.py`, and `package.json` includes a `postinstall` (`npm run setup:python`) hook that runs `pip install -r requirements.txt` automatically when `pip` is available. Because JavaScript cosine similarity fallbacks are disabled, SmartMatch (`POST /api/match`) requires Python 3 + `numpy` in the runtime environment and returns HTTP `503` (`similarityEngine: null`) when `numpy` is missing.
- **Demo Catalog & Workspace Persistence:** Opportunity listings (`src/data/seedData.ts`) remain fictional demo fixtures. Signed-out demo mode persists workspace edits and proposal drafts in browser `localStorage` (`skill2earn_workspace_v4`), while authenticated users sync workspace state (`users/{uid}/workspace/state`) via Firebase Authentication and Cloud Firestore.
- **Live Key Required for SmartMatch:** If `PARAM_API_KEY` is unset, `POST /api/match` returns `{ configured: false, similarityEngine: null, results: [] }` with an explicit configuration message and never generates fake AI scores.

---

## Setup & Verification

### Prerequisites

- **Node.js 20+** (tested on Node v22.24.0) and **npm**
- **Python 3 + NumPy** (required for SmartMatch ranking: `pip install -r requirements.txt`)

### Setup

1. Install Node dependencies (also invokes `postinstall` to install `requirements.txt` when `pip` is available):
   ```bash
   npm install
   ```
2. Or install Python dependencies directly:
   ```bash
   pip install -r requirements.txt
   ```
3. Configure `.env` from `.env.example` (never commit real secrets or expose `PARAM_API_KEY` to `VITE_*` variables):
   ```bash
   cp .env.example .env
   ```
   ```env
   APP_URL="http://localhost:3000"
   PARAM_API_KEY="your-bharatgen-param2-api-key"
   ```

### Run, Build & Test

- **Development server (Express + Vite on port 3000):** `npm run dev`
- **Type-check:** `npm run lint` (`tsc --noEmit`)
- **Production build & start:** `npm run build && npm start` (`node server.ts`)
- **Backend & route tests (Node 22 native):** `node --test src/server/paramEmbeddings.test.ts`
- **Frontend logic tests:** `npx tsx --test src/utils/workspaceLogic.test.ts`
- **Python syntax check:** `python3 -m py_compile scripts/cosine_similarity.py`
