# Product Requirements Document (PRD) — FinSight

## 1. Product Overview

**Product name:** FinSight  
**Type:** AI-powered personal finance management platform  
**Target users:** Individuals and households who want to track spending, manage budgets, set savings goals, and receive intelligent, data-grounded financial advice  
**Core value proposition:** FinSight combines structured financial tracking with a large language model (LLM) to turn raw transaction data into actionable, personalised financial insights — without requiring users to interpret numbers themselves.

---

## 2. Problem Statement

Most personal finance tools show users their data but don't help them understand it. Users face three gaps:

1. **Insight gap** — raw charts and tables don't tell users what to do differently
2. **Context gap** — generic financial advice ignores a user's specific spending patterns, goals, and uploaded documents
3. **Complexity gap** — multi-person households struggle to track shared finances in one place

FinSight closes all three gaps by combining a relational financial database, a document RAG pipeline, and an LLM agent that synthesises everything into personalised, grounded recommendations.

---

## 3. Goals and Success Metrics

| Goal | Success Metric |
|------|---------------|
| Enable complete financial tracking | Users can log transactions, set budgets, and create goals within 5 minutes of registration |
| Deliver useful AI insights | AI health check generates a structured report with ≥3 actionable recommendations |
| Support household collaboration | Multiple users can share a household and view shared transaction data |
| Operate without API key | Full app functionality available in mock mode — 0 broken pages without ANTHROPIC_API_KEY |
| Maintain performance | Transaction list loads in < 500ms for up to 1000 rows |

---

## 4. User Personas

### 4.1 Individual Tracker — "Alex"
- Age 28, software engineer, tracks personal spending
- Wants to understand where money goes each month
- Interested in AI-generated suggestions to save more
- Uses the Dashboard and AI Health Check features most

### 4.2 Household Manager — "Sam"
- Age 35, manages household finances for a family of 3
- Needs to track shared expenses and set household budgets
- Uploads bank statements and receipts for AI analysis
- Uses Transactions, Budgets, and Documents features

### 4.3 Admin / Power User — "Morgan"
- Manages multiple households or a demo environment
- Monitors LLM token usage and system health
- Uses the Admin Panel to reset demo data and view usage stats

---

## 5. Feature Requirements

### 5.1 Authentication & User Management

| ID | Requirement | Priority |
|----|-------------|----------|
| AUTH-01 | Users can register with email, password, and name | Must have |
| AUTH-02 | Passwords are hashed with bcrypt (saltRounds=12) before storage | Must have |
| AUTH-03 | Users receive a JWT on login, used for all subsequent API calls | Must have |
| AUTH-04 | Invalid or expired tokens return 401 Unauthorized | Must have |
| AUTH-05 | Dev bypass mode: no token required in local development | Nice to have |

---

### 5.2 Household Management

| ID | Requirement | Priority |
|----|-------------|----------|
| HH-01 | Users can create a household; creator becomes the owner | Must have |
| HH-02 | Owners can invite other users to their household | Must have |
| HH-03 | Owners can remove members from the household | Must have |
| HH-04 | Each user can belong to multiple households | Must have |
| HH-05 | All financial data (transactions, budgets, goals) is scoped to a household | Must have |
| HH-06 | Non-owners cannot modify household membership or settings | Must have |

---

### 5.3 Transaction Tracking

| ID | Requirement | Priority |
|----|-------------|----------|
| TXN-01 | Users can create transactions with amount, category, type (income/expense), date, description | Must have |
| TXN-02 | Transactions are listed with resolved category name and user name (SQL JOIN) | Must have |
| TXN-03 | Users can filter transactions by month and category | Must have |
| TXN-04 | Users can update and delete their transactions | Must have |
| TXN-05 | Users can add text notes to any transaction (stored in MongoDB) | Should have |
| TXN-06 | Notes support tags for organisation | Nice to have |

---

### 5.4 Budget Management

| ID | Requirement | Priority |
|----|-------------|----------|
| BUD-01 | Owners can create a monthly budget limit per spending category | Must have |
| BUD-02 | Only one budget per household per category (enforced by UNIQUE constraint) | Must have |
| BUD-03 | A budget status endpoint returns spent, remaining, and percentUsed per category | Must have |
| BUD-04 | Owners can update the budget limit amount | Must have |

---

### 5.5 Savings Goals

| ID | Requirement | Priority |
|----|-------------|----------|
| GOAL-01 | Users can create savings goals with name, target amount, and deadline | Must have |
| GOAL-02 | API returns percentComplete, daysRemaining, and onTrack for each goal | Must have |
| GOAL-03 | Users can update the current saved amount toward a goal | Must have |
| GOAL-04 | Users can delete goals they no longer need | Must have |

---

### 5.6 Document Upload & RAG

| ID | Requirement | Priority |
|----|-------------|----------|
| DOC-01 | Users can upload financial documents (PDF, images) via multipart form | Must have |
| DOC-02 | Uploaded documents are chunked and vectorised asynchronously | Must have |
| DOC-03 | Users can query uploaded documents with natural language | Must have |
| DOC-04 | Retrieved document chunks are injected into LLM context for grounded advice | Must have |
| DOC-05 | Document processing status is tracked (ragProcessed flag) | Should have |
| DOC-06 | Embedding vectors are stored in a pgvector-compatible format for production | Should have |

---

### 5.7 AI Financial Health Check

| ID | Requirement | Priority |
|----|-------------|----------|
| AI-01 | System generates a structured financial health report using LLM | Must have |
| AI-02 | Report includes: title, summary, recommendations[], categoryBreakdown, potentialSavings | Must have |
| AI-03 | LLM context includes transactions, budgets, goals, and RAG document chunks | Must have |
| AI-04 | App works fully in mock mode when no API key is configured | Must have |
| AI-05 | AI responses stream to the client in real-time via Server-Sent Events (SSE) | Should have |
| AI-06 | Each AI call records token usage (input, output, estimated cost) | Should have |
| AI-07 | Agent run steps are persisted to MongoDB for audit and history | Should have |
| AI-08 | LLM is instructed via a system prompt with persona, constraints, and output format | Must have |

---

### 5.8 Insights History

| ID | Requirement | Priority |
|----|-------------|----------|
| INS-01 | Users can view a history of past AI insight reports | Must have |
| INS-02 | Each insight record shows the model used, tokens consumed, and timestamp | Should have |
| INS-03 | Agent run step logs are accessible for transparency | Nice to have |

---

### 5.9 Admin Panel

| ID | Requirement | Priority |
|----|-------------|----------|
| ADM-01 | Admins can view all registered users | Must have |
| ADM-02 | Owners can view LLM token usage and estimated cost for their household | Must have |
| ADM-03 | System health endpoint reports database connectivity status | Must have |
| ADM-04 | Owners can reset household data to demo seed state | Nice to have |

---

### 5.10 Security & Infrastructure

| ID | Requirement | Priority |
|----|-------------|----------|
| SEC-01 | All API inputs validated with Zod before database writes | Must have |
| SEC-02 | All string inputs sanitised to strip dangerous characters (XSS/injection prevention) | Must have |
| SEC-03 | SQL queries use parameterised placeholders to prevent SQL injection | Must have |
| SEC-04 | AI and write endpoints are rate-limited to prevent abuse | Must have |
| SEC-05 | Secrets (API keys, JWT secret) managed via .env, excluded from version control | Must have |
| SEC-06 | Docker + docker-compose provided for consistent deployments | Should have |
| SEC-07 | GitHub Actions CI pipeline runs tests and build on every push and PR | Should have |

---

## 6. Non-Functional Requirements

| Category | Requirement |
|----------|-------------|
| Performance | Transaction list endpoint responds in < 500ms for ≤ 1000 rows |
| Availability | App runs fully in offline/mock mode — no hard dependency on external APIs |
| Scalability | SQLite for development; schema is PostgreSQL-compatible for production |
| Maintainability | All routes, middleware, and services are modular and independently testable |
| Observability | Token usage and agent run steps logged for monitoring |
| Accessibility | Frontend UI meets WCAG 2.1 AA baseline (keyboard navigation, colour contrast) |
| Browser support | Latest 2 versions of Chrome, Firefox, Safari, Edge |

---

## 7. User Stories

### Authentication
- As a new user, I want to register with my email and password so I can access my personal finance data securely.
- As a returning user, I want to log in and receive a token so I stay authenticated across sessions.

### Transactions
- As a user, I want to add a transaction with a category so I can track where my money goes.
- As a user, I want to search and filter my transactions by month so I can review spending for a specific period.
- As a user, I want to add notes to transactions so I can record context about unusual expenses.

### Budgets
- As a household owner, I want to set a monthly budget per category so the household has spending limits.
- As a user, I want to see how much of each budget I've used so I know when I'm close to my limit.

### Goals
- As a user, I want to create a savings goal with a deadline so I can track progress toward a financial target.
- As a user, I want to see if I'm on track to meet my goal based on my current savings rate.

### AI Insights
- As a user, I want the AI to analyse my transactions and give me personalised recommendations so I can improve my finances.
- As a user, I want AI responses to stream in real-time so I don't stare at a loading spinner.
- As a user, I want the AI to use context from my uploaded documents so advice is relevant to my situation.

### Documents
- As a user, I want to upload a bank statement so the AI can reference it when generating advice.
- As a user, I want to query my uploaded documents with natural language to find relevant information quickly.

### Admin
- As an admin, I want to monitor LLM token usage so I can track API costs for the household.
- As an admin, I want to check system health so I know if any database connections are down.

---

## 8. Out of Scope (v1)

- Mobile native application (iOS / Android)
- Bank account direct integration (Open Banking / Plaid)
- Real-time multi-user collaborative editing
- Email / push notifications for budget alerts
- Multi-currency support
- Recurring transaction scheduling
- Tax report generation

---

## 9. Dependencies

| Dependency | Purpose | Risk |
|------------|---------|------|
| Anthropic Claude API | LLM for insight generation | Medium — mitigated by mock fallback |
| MongoDB | Document store for notes and insights | Low — in-memory fallback implemented |
| SQLite / PostgreSQL | Relational data store | Low — SQLite requires no server in dev |
| Node.js 20 | Backend runtime | Low |
| React 18 | Frontend framework | Low |

---

## 10. Release Criteria

A version is considered releasable when:

1. All **Must have** requirements are implemented and passing tests
2. CI pipeline (GitHub Actions) passes on `main` — backend tests green, frontend build succeeds
3. App runs in mock mode (no ANTHROPIC_API_KEY) without any broken pages or console errors
4. All 8 frontend routes render without errors
5. Seed data loads cleanly: `npm run seed` completes without FK constraint errors
6. No secrets committed to version control
