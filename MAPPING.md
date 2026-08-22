# MAPPING.md — Topic Implementation Traceability Matrix

This document maps **every required topic** from the capstone specification to the exact file(s), route(s), and function(s) implementing it in **FinSight**.

---

## 1. AI App Engineering

| Required Topic | File / Path | Function / Element | Description |
|---|---|---|---|
| **LLM API integration** | [`backend/src/services/llmService.js`](file:///c:/FinSight/backend/src/services/llmService.js) | `generateStructuredInsight` | Invokes Anthropic Claude API (`@anthropic-ai/sdk`) with fallback engine |
| **Prompt engineering** | [`backend/src/services/llmService.js`](file:///c:/FinSight/backend/src/services/llmService.js) | `FINANCIAL_HEALTH_SYSTEM_PROMPT` | System prompts setting persona, tone, and financial grounding constraints |
| **Structured outputs** | [`backend/src/services/llmService.js`](file:///c:/FinSight/backend/src/services/llmService.js) | JSON regex & Zod validator | Parses and guarantees structured JSON response format for financial recommendations |
| **Function calling / tool use** | [`backend/src/services/agentService.js`](file:///c:/FinSight/backend/src/services/agentService.js) | `AGENT_TOOLS` | Declarative tool implementations (`getTransactions`, `getBudgetStatus`, `searchDocuments`) |
| **Multi-step agent** | [`backend/src/services/agentService.js`](file:///c:/FinSight/backend/src/services/agentService.js) | `runFinancialHealthCheckAgent` | Executes 4-step Financial Health Check flow with step logging to MongoDB |
| **RAG** | [`backend/src/services/ragService.js`](file:///c:/FinSight/backend/src/services/ragService.js) | `indexDocument`, `searchDocuments` | Chunks uploaded receipts/statements, embeds into vector index, retrieves grounded chunks |
| **LLM eval sets** | [`evals/run_evals.js`](file:///c:/FinSight/evals/run_evals.js) & [`evals/eval_dataset.json`](file:///c:/FinSight/evals/eval_dataset.json) | `executeEvalSuite`, `scoreAnswer` | 15-scenario benchmark suite scoring groundedness and accuracy |
| **Prompt injection awareness & defenses** | [`backend/src/middleware/sanitization.js`](file:///c:/FinSight/backend/src/middleware/sanitization.js) | `sanitizeText`, `sanitizeInputMiddleware` | Neutralizes jailbreak instruction strings and HTML tags before reaching LLM |
| **Streaming responses** | [`backend/src/services/llmService.js`](file:///c:/FinSight/backend/src/services/llmService.js) & [`backend/src/routes/ai.routes.js`](file:///c:/FinSight/backend/src/routes/ai.routes.js) | `streamInsightResponse`, `POST /stream-insight` | Streams token-by-token reasoning output via Server-Sent Events (SSE) |
| **Token & cost monitoring** | [`backend/src/services/tokenTrackerService.js`](file:///c:/FinSight/backend/src/services/tokenTrackerService.js) | `recordTokenUsage`, `getTokenUsageSummary` | Calculates prompt/completion tokens and estimated USD costs per call |

---

## 2. Auth & Security

| Required Topic | File / Path | Function / Element | Description |
|---|---|---|---|
| **Password hashing** | [`backend/src/middleware/auth.js`](file:///c:/FinSight/backend/src/middleware/auth.js) | `hashPassword`, `verifyPassword` | Uses `bcryptjs` with salt rounds = 10 for password hashing |
| **JWT issuance & verification** | [`backend/src/middleware/auth.js`](file:///c:/FinSight/backend/src/middleware/auth.js) | `generateToken`, `authenticateToken` | Issues and verifies signed JWT access tokens for protected REST routes |
| **OAuth / 3rd-party login** | [`backend/src/middleware/auth.js`](file:///c:/FinSight/backend/src/middleware/auth.js) & [`backend/src/routes/auth.routes.js`](file:///c:/FinSight/backend/src/routes/auth.routes.js) | `handleGoogleOAuthLogin`, `POST /google` | Alternative Google OAuth authentication workflow |
| **Role-based authorization checks** | [`backend/src/middleware/auth.js`](file:///c:/FinSight/backend/src/middleware/auth.js) | `requireHouseholdRole('owner')` | RBAC middleware guarding budget and household member mutations |
| **Rate limiting on write/AI endpoints** | [`backend/src/middleware/rateLimiter.js`](file:///c:/FinSight/backend/src/middleware/rateLimiter.js) | `aiRateLimiter`, `writeRateLimiter` | `express-rate-limit` restricting write and AI endpoints to 20 req/min |
| **Input sanitization & injection awareness** | [`backend/src/middleware/sanitization.js`](file:///c:/FinSight/backend/src/middleware/sanitization.js) | `sanitizeInputMiddleware` | Automatic body text sanitization on all incoming HTTP payloads |

---

## 3. Backend & System Design

| Required Topic | File / Path | Function / Element | Description |
|---|---|---|---|
| **RESTful endpoint design** | [`backend/src/app.js`](file:///c:/FinSight/backend/src/app.js) & [`backend/src/routes/`](file:///c:/FinSight/backend/src/routes/) | `/api/v1/*` routes | Structured resource routes for auth, households, transactions, budgets, goals, docs, AI, admin |
| **Middleware** | [`backend/src/middleware/errorHandler.js`](file:///c:/FinSight/backend/src/middleware/errorHandler.js) | `errorHandler`, auth, rate-limiter | Centralized Express error handler, auth token validator, sanitizers, and rate-limiters |
| **Environment variables & secrets management** | [`backend/src/app.js`](file:///c:/FinSight/backend/src/app.js) & [`backend/src/db/dbClient.js`](file:///c:/FinSight/backend/src/db/dbClient.js) | `process.env.*` | `.env` configuration management for DB URLs, JWT secrets, and Anthropic keys |
| **Request body validation** | [`backend/src/routes/auth.routes.js`](file:///c:/FinSight/backend/src/routes/auth.routes.js) & [`backend/src/routes/transactions.routes.js`](file:///c:/FinSight/backend/src/routes/transactions.routes.js) | `z.object({...}).parse()` | Zod schemas validating HTTP request body fields |
| **File upload handling** | [`backend/src/routes/documents.routes.js`](file:///c:/FinSight/backend/src/routes/documents.routes.js) | `multer` diskStorage upload handler | Handles PDF, CSV, and image uploads for receipt metadata and RAG indexing |
| **Backend deployment** | [`backend/Dockerfile`](file:///c:/FinSight/backend/Dockerfile) & [`README.md`](file:///c:/FinSight/README.md) | Dockerfile & deployment guide | Containerized deployment ready for Render, Railway, or Fly.io |

---

## 4. Engineering Practices

| Required Topic | File / Path | Function / Element | Description |
|---|---|---|---|
| **Git workflow** | Workspace root `.git` | Git history & feature commits | Git repository initialized with structured feature commits |
| **Writing unit tests** | [`backend/tests/unit/financialCalculations.test.js`](file:///c:/FinSight/backend/tests/unit/financialCalculations.test.js) & [`backend/tests/unit/evalScoring.test.js`](file:///c:/FinSight/backend/tests/unit/evalScoring.test.js) | Jest test suites | Unit tests for budget rollups, savings rates, goal calculations, and eval scoring |
| **Automated API testing / integration tests** | [`backend/tests/integration/api.test.js`](file:///c:/FinSight/backend/tests/integration/api.test.js) | Supertest integration suite | Integration tests for auth registration, transaction SQL JOIN queries, RBAC, and AI endpoints |
| **Containerization with Docker** | [`docker-compose.yml`](file:///c:/FinSight/docker-compose.yml), [`backend/Dockerfile`](file:///c:/FinSight/backend/Dockerfile), [`frontend/Dockerfile`](file:///c:/FinSight/frontend/Dockerfile) | Multi-container Docker stack | Compose stack binding PostgreSQL with pgvector, MongoDB, Express backend, and React frontend |

---

## 5. Frontend & Core JS Fundamentals

| Required Topic | File / Path | Function / Element | Description |
|---|---|---|---|
| **LLM/async data fetching** | [`frontend/src/utils/api.js`](file:///c:/FinSight/frontend/src/utils/api.js) | `apiFetch` | Asynchronous fetch wrapper with authorization headers, loading states, and error handling |
| **Client-side routing** | [`frontend/src/App.jsx`](file:///c:/FinSight/frontend/src/App.jsx) | `BrowserRouter`, `Routes`, `Route` | React Router client-side routing across 7 distinct pages |
| **Form handling** | [`frontend/src/pages/Transactions.jsx`](file:///c:/FinSight/frontend/src/pages/Transactions.jsx) & [`frontend/src/pages/BudgetsGoals.jsx`](file:///c:/FinSight/frontend/src/pages/BudgetsGoals.jsx) | Controlled form components | Controlled input state handlers and validation for transaction and budget creation |
| **Side effects with useEffect** | [`frontend/src/pages/Dashboard.jsx`](file:///c:/FinSight/frontend/src/pages/Dashboard.jsx) | `useEffect` data loaders | Fetches relational metrics upon component mount |
| **Responsive layout & styling** | [`frontend/src/index.css`](file:///c:/FinSight/frontend/src/index.css) | Dark Glassmorphism CSS design system | Curated HSL colors, CSS variables, glassmorphism cards, and dynamic micro-animations |
| **Frontend deployment** | [`frontend/Dockerfile`](file:///c:/FinSight/frontend/Dockerfile) & [`README.md`](file:///c:/FinSight/README.md) | Nginx Dockerfile & deployment guide | Multi-stage Docker build served via Nginx for Vercel/Netlify deployment |
| **JS Fundamentals: async/await** | [`frontend/src/utils/api.js`](file:///c:/FinSight/frontend/src/utils/api.js) | `apiFetch` | Clean asynchronous execution pipeline using modern `async/await` |
| **JS Fundamentals: Promises vs callbacks** | [`frontend/src/utils/promiseVsCallback.js`](file:///c:/FinSight/frontend/src/utils/promiseVsCallback.js) | `fetchDataWithCallback` vs `retryPromise` | Explains callback-based patterns vs native Promise retry utilities |
| **JS Fundamentals: Closures** | [`frontend/src/hooks/useDebounceClosure.js`](file:///c:/FinSight/frontend/src/hooks/useDebounceClosure.js) | `useDebounceClosure` | Custom hook maintaining closure over enclosed timer reference state |
| **JS Fundamentals: Hoisting** | [`frontend/src/utils/hoistingDemo.js`](file:///c:/FinSight/frontend/src/utils/hoistingDemo.js) | `executeHoistingDemo` | Contrasts function declaration hoisting vs Temporal Dead Zone of `const` arrow functions |
| **JS Fundamentals: Event loop** | [`frontend/src/utils/eventLoopDemo.js`](file:///c:/FinSight/frontend/src/utils/eventLoopDemo.js) & [`frontend/src/pages/HealthCheckAgent.jsx`](file:///c:/FinSight/frontend/src/pages/HealthCheckAgent.jsx) | `scheduleNonBlockingUpdate` | Uses `setTimeout` macro-tasks to keep Event Loop and React UI thread non-blocking during SSE token streaming |

---

## 6. NoSQL (MongoDB)

| Required Topic | File / Path | Function / Element | Description |
|---|---|---|---|
| **CRUD operations** | [`backend/src/db/mongoModels.js`](file:///c:/FinSight/backend/src/db/mongoModels.js) | `createNote`, `createReceipt`, `createInsight`, `createAgentRun` | Complete CRUD operations for notes, receipts, insights, and agent execution runs |
| **Schema modeling** | [`backend/src/db/mongoModels.js`](file:///c:/FinSight/backend/src/db/mongoModels.js) | `NoteSchema`, `ReceiptSchema`, `InsightSchema`, `AgentRunSchema` | Mongoose schemas modeling document structures |
| **Embedding vs. referencing** | [`backend/src/db/mongoModels.js`](file:///c:/FinSight/backend/src/db/mongoModels.js) | Architectural comment block | Transaction notes are embedded; AI insights are referenced separately to prevent BSON document bloat |
| **Indexing for query performance** | [`backend/src/db/mongoModels.js`](file:///c:/FinSight/backend/src/db/mongoModels.js) | `Schema.index({...})` | Compound indexes on `userId` + `createdAt`, `householdId` + `createdAt` for fast chronological lookups |
| **Aggregation pipelines** | [`backend/src/db/mongoModels.js`](file:///c:/FinSight/backend/src/db/mongoModels.js) & [`backend/src/routes/transactions.routes.js`](file:///c:/FinSight/backend/src/routes/transactions.routes.js) | `getNotesTagAggregation`, `GET /notes/tag-summary` | Aggregation pipeline grouping and counting note tags by user |

---

## 7. SQL (PostgreSQL)

| Required Topic | File / Path | Function / Element | Description |
|---|---|---|---|
| **Relational schema design** | [`backend/src/db/schema.sql`](file:///c:/FinSight/backend/src/db/schema.sql) | SQL DDL DDL script | Primary/Foreign Key relations across `users`, `households`, `household_members`, `categories`, `budgets`, `goals`, `transactions`, `document_embeddings` |
| **SQL JOINS** | [`backend/src/db/dbClient.js`](file:///c:/FinSight/backend/src/db/dbClient.js) & [`backend/src/routes/transactions.routes.js`](file:///c:/FinSight/backend/src/routes/transactions.routes.js) | `getMonthlyCategorySpend`, `GET /transactions` | SQL JOIN queries combining `transactions`, `categories`, and `users` to report monthly category spending |
