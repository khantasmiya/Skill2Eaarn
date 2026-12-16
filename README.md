# Skill2Earn 3.0

Skill2Earn 3.0 is a skill-to-opportunity workspace and semantic matching prototype powered by **BharatGen Param 2 Embeddings** (`param2-embedding`) and **cosine similarity**.

> **Illustrative Demo Data Notice:** All opportunities, engagements, learner profiles, portfolio case studies, skills, and numerical figures preloaded in this workspace (`src/data/seedData.ts`) are illustrative demo fixtures only. The application does not connect to live employers, verified clients, real job boards, payment rails, escrow contracts, or external settlement providers.

---

## AI Model & Semantic Matching Architecture

Skill2Earn 3.0 uses **one AI model only**: BharatGen `param2-embedding`. There are no Gemini, OpenAI, GPT, Claude, Hugging Face, Sentence Transformer, LLM, or external AI reranker calls or fallbacks anywhere in the codebase.

### 1. Official BharatGen Param 2 Endpoint & Request Format

All embedding calls run exclusively on the Node.js/Express backend (`src/server/paramEmbeddings.ts` and `src/server/apiRouter.ts`):

- **Endpoint:** `POST https://api-3cf4b59f.bharatgen.com/v1/embeddings`
- **Model ID:** `param2-embedding`
- **Request Headers:**
  ```http
  Authorization: Bearer ${PARAM_API_KEY}
  Content-Type: application/json
  ```
- **Request JSON Body:**
  ```json
  {
    "model": "param2-embedding",
    "input": "TEXT_TO_EMBED"
  }
  ```
- **Security & Secret Handling:** `PARAM_API_KEY` is read solely from server-side `process.env.PARAM_API_KEY`. It is never bundled into Vite client code, returned in API responses, or stored in public repository files.

### 2. Backend Endpoints

- `GET /api/health` — Reports `{ ok: true, paramConfigured: boolean, model: "param2-embedding" }`.
- `POST /api/embeddings` — Validates `input` (non-empty string, max 4,000 characters), calls BharatGen Param 2, and returns `{ model: "param2-embedding", dimensions, embedding }`. Returns `503` if `PARAM_API_KEY` is missing.
- `POST /api/match` — Validates `queryText` (max 4,000 characters) and `candidates` (1 to 30 `{ id, text }` items, each up to 4,000 characters). If `PARAM_API_KEY` is unconfigured, returns `{ configured: false, model: "param2-embedding", results: [] }` without synthetic AI scores. When configured, embeds the query and each candidate via `param2-embedding`, then ranks candidates by cosine similarity.

### 3. Cosine Similarity Matching Method

Once `param2-embedding` vectors are returned, `rankWithNumpyOrFallback` (`src/server/paramEmbeddings.ts`) computes cosine similarity:

$$\text{cosine\_similarity}(\mathbf{a}, \mathbf{b}) = \frac{\mathbf{a} \cdot \mathbf{b}}{\|\mathbf{a}\|_2 \, \|\mathbf{b}\|_2}$$

- **NumPy Engine (`scripts/cosine_similarity.py`):** When `python3` with `numpy` (`requirements.txt`) is installed, Node invokes `scripts/cosine_similarity.py` over stdin/stdout JSON (`similarityEngine: "numpy"`), computing `np.dot(q, c) / (np.linalg.norm(q) * np.linalg.norm(c))`.
- **IEEE-754 `Float64Array` Fallback (`cosineSimilarity`):** In Node-only runtime containers where `numpy` is not installed, `rankWithNumpyOrFallback` transparently runs the exact deterministic `Float64Array` cosine similarity implementation (`similarityEngine: "float64-cosine"`) and reports the active `similarityEngine` in the `/api/match` response.

---

## Application Pages

All 8 workspace views are preserved in a responsive dark UI:

1. **Landing Page** (`src/pages/LandingPage.tsx`) — Workspace overview, architectural metrics, and illustrative demo disclosure.
2. **Dashboard** (`src/pages/DashboardPage.tsx`) — Active demo engagements, suggested opportunities, and local skill readiness summary.
3. **Discover Opportunities** (`src/pages/DiscoverPage.tsx`) — Search, filter, inspect sample briefs, and run live **Match to Profile** semantic ranking (`POST /api/match`).
4. **Learning Studio** (`src/pages/StudioPage.tsx`) — Sample learning tracks with local browser progress tracking.
5. **Portfolio** (`src/pages/PortfolioPage.tsx`) — Sample case studies and local-only portfolio entries.
6. **My Profile** (`src/pages/ProfilePage.tsx`) — Editable local profile headline, bio, skills, and availability used as the query text for semantic matching.
7. **Saved Opportunities** (`src/pages/SavedPage.tsx`) — Bookmarked sample opportunities with status filtering.
8. **Settings** (`src/pages/SettingsPage.tsx`) — Local display preferences, browser data reset, and server connection status.

---

## Setup Instructions

### Prerequisites

- **Node.js 20+** (tested on Node 22) and **npm**
- **Python 3 + NumPy** (optional for `numpy` mode; install via `pip install -r requirements.txt`)

### Installation

1. Install Node.js dependencies:
   ```bash
   npm install
   ```
2. *(Optional)* Install Python NumPy for `scripts/cosine_similarity.py`:
   ```bash
   pip install -r requirements.txt
   ```
3. Configure environment variables by copying `.env.example` to `.env` (never commit `.env` or real secrets):
   ```bash
   cp .env.example .env
   ```
   Set `PARAM_API_KEY` in `.env` or your runtime secret manager:
   ```env
   APP_URL="http://localhost:3000"
   PARAM_API_KEY="your-bharatgen-param2-api-key"
   ```

### Running & Building

- **Development server (Express + Vite on port 3000):**
  ```bash
  npm run dev
  ```
- **Type-check:**
  ```bash
  npm run lint
  ```
- **Production build & start:**
  ```bash
  npm run build
  npm start
  ```

### Running Tests

- **Unit & API integration tests (uses mocked `fetch` for upstream Param 2 requests):**
  ```bash
  npx tsx --test src/utils/workspaceLogic.test.ts src/server/paramEmbeddings.test.ts
  ```
- **Python syntax check for NumPy scorer:**
  ```bash
  python3 -m py_compile scripts/cosine_similarity.py
  ```

---

## Platform Metadata Note

`metadata.json` retains `"majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]` solely as an environment capability descriptor required by the host template. No Gemini SDK (`@google/genai`), `GEMINI_API_KEY`, or Gemini API call exists in the project.
