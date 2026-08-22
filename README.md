# FinSight — AI-Powered Personal Finance & Household Budgeting Platform

FinSight is a full-stack personal finance and household budgeting platform featuring an AI layer powered by Retrieval-Augmented Generation (RAG) and an autonomous multi-step agent ("Financial Health Check"). Users track transactions, category budgets, and savings goals; upload receipts and bank statements; and receive AI-generated financial recommendations grounded in their actual relational ledgers and vector-indexed documents.

---

## 🌟 Key Features & Tech Stack

- **Frontend:** React (Vite) + React Router + Lucide Icons + Dark Glassmorphic Design System
- **Backend:** Node.js + Express REST API
- **Relational DB (SQL):** PostgreSQL (`pgvector`) with full PK/FK normalization and SQL JOIN category rollups
- **Document DB (NoSQL):** MongoDB for embedded transaction notes, file metadata, standalone insights, and multi-step agent logs
- **AI & RAG Layer:** Anthropic Claude API (`@anthropic-ai/sdk`), vector document chunking & cosine similarity retrieval, Zod structured outputs, SSE token streaming
- **Security & Auth:** Password hashing (`bcryptjs`), JWT access tokens, Google OAuth 3rd-party authentication, Household RBAC (`owner` vs `member`), rate limiting (`express-rate-limit`), prompt injection defenses & input sanitization
- **DevOps & Evals:** Docker Compose multi-container stack, 15-scenario LLM evaluation benchmark suite (`/evals`), Jest unit & Supertest integration test suite

---

## 🚀 Quick Start (Local Setup)

### Prerequisites
- Node.js (v18+)
- Docker & Docker Compose (Optional for full container stack)

### 1. Install Dependencies
```bash
# Install backend packages
cd backend
npm install

# Install frontend packages
cd ../frontend
npm install
```

### 2. Environment Variables (`backend/.env`)
Create a `backend/.env` file with the following variables:
```env
PORT=5000
NODE_ENV=development
JWT_SECRET=finsight-super-secret-jwt-key-2026

# Optional: Add your Anthropic Claude API Key (Fallback mock engine activates if omitted)
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# Optional: PostgreSQL & MongoDB URLs (Local SQLite and memory fallback activate automatically if offline)
DATABASE_URL=postgres://postgres:postgrespassword@localhost:5432/finsight
MONGODB_URI=mongodb://localhost:27017/finsight
```

### 3. Run Development Servers
```bash
# Terminal 1: Run Backend (Auto-seeds database on startup)
cd backend
npm run dev

# Terminal 2: Run Frontend
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser. Default login credentials:
- **Email:** `alex@finsight.app`
- **Password:** `Password123!`

---

## 🐳 Docker Container Deployment

To launch the complete application stack (PostgreSQL with `pgvector`, MongoDB, Express Backend, and Nginx Frontend) with Docker Compose:

```bash
docker-compose up --build
```
- Frontend will be accessible at `http://localhost:80`
- Backend API will be accessible at `http://localhost:5000`

---

## 🧪 Running Automated Tests & LLM Evals

### 1. Unit & Integration Test Suite (Jest & Supertest)
```bash
cd backend
npm test
```
*Executes unit tests for financial calculations, eval rubric scoring, and integration tests for Auth, Transactions SQL JOINs, RBAC, and AI Endpoints.*

### 2. LLM Groundedness & Accuracy Evaluation Benchmark
```bash
node evals/run_evals.js
```
*Executes the 15-scenario benchmark evaluation suite, scoring groundedness and accuracy against ground truth criteria, printing a summary table, and saving `evals/eval_results.json`.*

---

## 📋 Academic Topic Traceability (`MAPPING.md`)

Every required capstone topic is implemented as a working feature and tagged in code using `// TOPIC: [Topic Name]`. 
For a complete matrix mapping every topic to its exact implementing file, line number, route, and component, refer to [`MAPPING.md`](file:///c:/FinSight/MAPPING.md).

---

## ☁️ Deployment Instructions

### Backend Deployment (Render / Railway / Fly.io)
1. Link your repository to Railway or Render.
2. Select Node.js environment and set Root Directory to `/backend`.
3. Set environment variables: `PORT`, `NODE_ENV=production`, `JWT_SECRET`, `DATABASE_URL`, `MONGODB_URI`, `ANTHROPIC_API_KEY`.
4. Build command: `npm install`. Start command: `node src/app.js`.

### Frontend Deployment (Vercel / Netlify)
1. Link your repository to Vercel or Netlify.
2. Set Root Directory to `/frontend`.
3. Build command: `npm run build`. Output directory: `dist`.
