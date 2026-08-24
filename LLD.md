# Low-Level Design (LLD) — FinSight

## 1. Overview

This document describes the detailed implementation design of every major module in FinSight: database schemas, API contracts, service interfaces, middleware logic, and frontend component structure.

---

## 2. Database Design

### 2.1 Relational Schema (SQLite / PostgreSQL)

#### `users`
```sql
CREATE TABLE users (
  id         VARCHAR(64) PRIMARY KEY,          -- e.g. 'usr_alex'
  email      VARCHAR(255) UNIQUE NOT NULL,
  password   VARCHAR(255) NOT NULL,             -- bcrypt hash, saltRounds=12
  name       VARCHAR(255) NOT NULL,
  role       VARCHAR(50)  DEFAULT 'user',       -- 'user' | 'admin'
  created_at DATETIME     DEFAULT CURRENT_TIMESTAMP
);
```

#### `households`
```sql
CREATE TABLE households (
  id         VARCHAR(64) PRIMARY KEY,
  name       VARCHAR(255) NOT NULL,
  created_by VARCHAR(64)  NOT NULL,
  created_at DATETIME     DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);
```

#### `household_members`
```sql
CREATE TABLE household_members (
  id           VARCHAR(64) PRIMARY KEY,
  household_id VARCHAR(64) NOT NULL,
  user_id      VARCHAR(64) NOT NULL,
  role         VARCHAR(50) DEFAULT 'member',    -- 'owner' | 'member'
  joined_at    DATETIME    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)      REFERENCES users(id)      ON DELETE CASCADE,
  UNIQUE (household_id, user_id)
);
```

#### `categories`
```sql
CREATE TABLE categories (
  id   VARCHAR(64) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  icon VARCHAR(50),
  type VARCHAR(20) CHECK (type IN ('expense', 'income'))
);
```

#### `transactions`
```sql
CREATE TABLE transactions (
  id           VARCHAR(64)    PRIMARY KEY,
  household_id VARCHAR(64)    NOT NULL,
  user_id      VARCHAR(64)    NOT NULL,
  category_id  VARCHAR(64)    NOT NULL,
  amount       DECIMAL(10,2)  NOT NULL,
  type         VARCHAR(20)    CHECK (type IN ('expense', 'income')),
  description  TEXT,
  date         DATE           NOT NULL,
  created_at   DATETIME       DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (household_id) REFERENCES households(id)  ON DELETE CASCADE,
  FOREIGN KEY (user_id)      REFERENCES users(id)        ON DELETE CASCADE,
  FOREIGN KEY (category_id)  REFERENCES categories(id)   ON DELETE CASCADE
);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);
```

#### `budgets`
```sql
CREATE TABLE budgets (
  id           VARCHAR(64)   PRIMARY KEY,
  household_id VARCHAR(64)   NOT NULL,
  category_id  VARCHAR(64)   NOT NULL,
  limit_amount DECIMAL(10,2) NOT NULL,
  period       VARCHAR(20)   DEFAULT 'monthly',
  created_at   DATETIME      DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id)  REFERENCES categories(id) ON DELETE CASCADE,
  UNIQUE (household_id, category_id)
);
CREATE INDEX idx_budgets_household ON budgets(household_id);
```

#### `goals`
```sql
CREATE TABLE goals (
  id             VARCHAR(64)   PRIMARY KEY,
  household_id   VARCHAR(64)   NOT NULL,
  name           VARCHAR(255)  NOT NULL,
  target_amount  DECIMAL(10,2) NOT NULL,
  current_amount DECIMAL(10,2) DEFAULT 0,
  deadline       DATE,
  created_at     DATETIME      DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE
);
CREATE INDEX idx_goals_created_at ON goals(created_at);
```

#### `document_embeddings`
```sql
CREATE TABLE document_embeddings (
  id             VARCHAR(64) PRIMARY KEY,
  household_id   VARCHAR(64) NOT NULL,
  document_id    VARCHAR(64) NOT NULL,
  chunk_index    INTEGER     NOT NULL,
  chunk_text     TEXT        NOT NULL,
  embedding_json TEXT        NOT NULL,   -- JSON array of floats; pgvector-compatible
  created_at     DATETIME    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE
);
```

---

### 2.2 MongoDB Schemas (Mongoose)

#### `NoteSchema`
```js
{
  transactionId : String,   // FK reference to SQLite transactions.id
  userId        : String,   // FK reference to SQLite users.id
  content       : String,   // required
  tags          : [String],
  createdAt     : Date      // auto
}
// Index: { userId: 1, createdAt: -1 }
// Design: EMBEDDED approach — notes always queried in context of a transaction/user
```

#### `ReceiptSchema`
```js
{
  householdId  : String,
  filename     : String,
  originalName : String,
  mimeType     : String,
  size         : Number,
  ragProcessed : Boolean,   // true once chunking pipeline completes
  chunksCount  : Number,
  uploadedBy   : String,
  createdAt    : Date
}
// Index: { householdId: 1, createdAt: -1 }
```

#### `InsightSchema`
```js
{
  householdId      : String,
  userId           : String,
  title            : String,
  summary          : String,
  recommendations  : [String],
  categoryBreakdown: Map(String, Number),
  potentialSavings : Number,
  modelUsed        : String,
  tokensUsed       : { input: Number, output: Number },
  createdAt        : Date
}
// Index: { householdId: 1, createdAt: -1 }
// Design: REFERENCED — queried independently (history page), can grow large
```

#### `AgentRunSchema`
```js
{
  householdId    : String,
  userId         : String,
  status         : String,   // 'running' | 'completed' | 'failed'
  steps          : [{
    stepNumber    : Number,
    toolCall      : String,
    resultSummary : String,
    executedAt    : Date
  }],
  structuredReport: Mixed,   // full InsightSchema shape
  durationMs     : Number,
  createdAt      : Date
}
// Design: nested sub-documents for steps — always read with parent run
```

---

## 3. API Endpoint Reference

All routes are prefixed: `/api/v1`

### 3.1 Auth Routes

| Method | Path | Auth | Body | Response |
|--------|------|------|------|----------|
| POST | `/auth/register` | None | `{email, password, name}` | `201 {token, user}` |
| POST | `/auth/login` | None | `{email, password}` | `200 {token, user}` or `401` |

**Zod validation schema (register):**
```js
z.object({
  email:    z.string().email(),
  password: z.string().min(8),
  name:     z.string().min(1)
})
```

---

### 3.2 Transactions Routes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/transactions` | JWT | List with JOIN (categories, users), filter by month/category |
| POST | `/transactions` | JWT | Create — Zod validated |
| PUT | `/transactions/:id` | JWT | Update amount, category, description |
| DELETE | `/transactions/:id` | JWT | Delete |
| GET | `/transactions/:id/notes` | JWT | List MongoDB notes for transaction |
| POST | `/transactions/:id/notes` | JWT | Add note (MongoDB NoteSchema) |

**SQL JOIN used in GET `/transactions`:**
```sql
SELECT t.*, c.name AS category_name, c.icon AS category_icon,
       u.name AS user_name, u.email AS user_email
FROM transactions t
JOIN categories c ON t.category_id = c.id
JOIN users u      ON t.user_id = u.id
WHERE t.household_id = ?
ORDER BY t.date DESC
```

---

### 3.3 Budgets Routes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/budgets` | JWT | List with category JOIN |
| POST | `/budgets` | JWT + owner | Create budget (UNIQUE household+category) |
| PUT | `/budgets/:id` | JWT + owner | Update limit_amount |
| GET | `/budgets/status` | JWT | Spend vs limit aggregation per category |

**Budget status query:**
```sql
SELECT b.id, b.limit_amount, c.name AS category_name,
       COALESCE(SUM(t.amount), 0) AS spent
FROM budgets b
JOIN categories c    ON b.category_id = c.id
LEFT JOIN transactions t ON t.category_id = b.category_id
  AND t.household_id = b.household_id
  AND strftime('%Y-%m', t.date) = strftime('%Y-%m', 'now')
WHERE b.household_id = ?
GROUP BY b.id
```

---

### 3.4 Goals Routes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/goals` | JWT | List goals with progress fields |
| POST | `/goals` | JWT | Create `{name, targetAmount, deadline}` |
| PUT | `/goals/:id` | JWT | Update currentAmount or target |
| DELETE | `/goals/:id` | JWT | Remove goal |

**Progress calculation (applied in route handler):**
```js
percentComplete = Math.min((currentAmount / targetAmount) * 100, 100)
daysRemaining   = Math.ceil((new Date(deadline) - Date.now()) / 86400000)
onTrack         = (currentAmount / daysSinceCreation) * daysRemaining >= (targetAmount - currentAmount)
```

---

### 3.5 Households Routes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/households` | JWT | List user's households (JOIN household_members) |
| POST | `/households` | JWT | Create household, add creator as owner |
| GET | `/households/:id/members` | JWT | List members (JOIN users) |
| POST | `/households/:id/members` | JWT + owner | Invite member |
| DELETE | `/households/:id/members/:userId` | JWT + owner | Remove member |

---

### 3.6 Documents Routes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/documents` | JWT | List uploaded documents for household |
| POST | `/documents/upload` | JWT | multipart/form-data upload → async RAG pipeline |
| POST | `/documents/query` | JWT | `{query}` → ranked chunk retrieval |

---

### 3.7 AI Routes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/ai/insight` | JWT | Generate structured insight (JSON response) |
| GET | `/ai/stream` | JWT | SSE streaming insight response |
| POST | `/ai/agent-run` | JWT | Full multi-step agent loop |

---

### 3.8 Admin Routes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/admin/users` | JWT + admin | List all users |
| GET | `/admin/token-usage` | JWT + owner | LLM token usage stats |
| GET | `/admin/system-health` | JWT + owner | DB connectivity check |
| POST | `/admin/reset-demo` | JWT + owner | Reset demo seed data |

---

## 4. Middleware Implementation

### 4.1 `authenticateToken(req, res, next)`
```
1. Read Authorization header → extract Bearer token
2. If no header: assign dev bypass user (usr_alex) → next()   [DEV ONLY]
3. jwt.verify(token, JWT_SECRET)
4. On success: req.user = { userId, email, role } → next()
5. On failure: res.status(401).json({ error: 'Invalid token' })
```

### 4.2 `requireHouseholdRole(requiredRole)`
```
1. Read householdId from req.params.householdId or req.body.householdId
2. Query household_members WHERE household_id=? AND user_id=req.user.userId
3. If no row OR row.role !== requiredRole → res.status(403)
4. Otherwise → next()
```

### 4.3 `sanitizeInputMiddleware(req, res, next)`
```
1. Recursively walk req.body
2. For every string value: strip <script>, SQL keywords, dangerous chars
3. Trimmed value written back to req.body → next()
```

### 4.4 `errorHandler(err, req, res, next)`
```
1. Log error to console (stack in dev, message in prod)
2. If err.status: res.status(err.status).json({ error: err.message })
3. Else: res.status(500).json({ error: 'Internal server error' })
```

### 4.5 Rate Limiters
```js
aiRateLimiter    = rateLimit({ windowMs: 15*60*1000, max: 20 })  // AI routes
writeRateLimiter = rateLimit({ windowMs: 15*60*1000, max: 100 }) // write routes
```

---

## 5. Service Layer

### 5.1 `llmService.js`

```
generateStructuredInsight(contextData):
  1. Build system prompt (FINANCIAL_HEALTH_SYSTEM_PROMPT)
  2. Build user message: JSON.stringify(contextData)
  3. If ANTHROPIC_API_KEY set:
       anthropicClient.messages.create({ model, max_tokens, system, messages })
       tokenTrackerService.recordUsage(response.usage)
       Extract JSON via regex /\{[\s\S]*\}/ + JSON.parse()
  4. If no key or parse fails: return mockDeterministicInsight()
  5. Return: { title, summary, recommendations[], categoryBreakdown, potentialSavings }

streamInsightResponse(contextData, res):
  1. res.setHeader('Content-Type', 'text/event-stream')
  2. res.setHeader('Cache-Control', 'no-cache')
  3. For each token chunk:
       res.write(`data: ${JSON.stringify({ token })}\n\n`)
  4. res.write('data: [DONE]\n\n')
  5. res.end()
```

### 5.2 `agentService.js`

```
runFinancialHealthAgent(householdId, userId):
  Step 1: Parallel tool calls
    [transactions, budgets, goals, ragChunks] = await Promise.all([
      getTransactions(householdId),
      getBudgetStatus(householdId),
      getGoals(householdId),
      retrieveDocumentContext('financial health summary', householdId)
    ])
  Step 2: Build contextData object
  Step 3: structuredReport = await generateStructuredInsight(contextData)
  Step 4: Persist AgentRunSchema { steps[], structuredReport } to MongoDB
  Step 5: Return structuredReport
```

### 5.3 `ragService.js`

```
processDocument(filePath, householdId, documentId):
  1. Read file content as text
  2. Split into chunks: ~500 tokens, 50-token overlap
  3. For each chunk:
       embedding = await generateEmbedding(chunk)
       INSERT INTO document_embeddings (id, household_id, document_id, chunk_index, chunk_text, embedding_json)
  4. Update MongoDB ReceiptSchema: { ragProcessed: true, chunksCount }

retrieveChunks(query, householdId, topK=5):
  1. queryEmbedding = await generateEmbedding(query)
  2. SELECT chunk_text, embedding_json FROM document_embeddings WHERE household_id=?
  3. For each row: similarity = cosineSimilarity(queryEmbedding, JSON.parse(embedding_json))
  4. Sort by similarity DESC, return top-K { chunkText, similarity }
```

### 5.4 `tokenTrackerService.js`

```
recordUsage(userId, householdId, usage):
  store.push({ userId, householdId, inputTokens: usage.input_tokens,
               outputTokens: usage.output_tokens, timestamp: Date.now() })

getUsageSummary(householdId):
  records = store.filter(r => r.householdId === householdId)
  totalInput  = sum(records.map(r => r.inputTokens))
  totalOutput = sum(records.map(r => r.outputTokens))
  estimatedCost = (totalInput / 1_000_000 * 3.00) + (totalOutput / 1_000_000 * 15.00)
  return { totalInput, totalOutput, estimatedCost, callCount: records.length }
```

---

## 6. Frontend Component Design

### 6.1 Routing Structure (`App.jsx`)

```jsx
<BrowserRouter>
  <Navbar />
  <Routes>
    <Route path="/"            element={<Dashboard />} />
    <Route path="/transactions" element={<Transactions />} />
    <Route path="/budgets"     element={<BudgetsGoals />} />
    <Route path="/documents"   element={<DocumentsRAG />} />
    <Route path="/agent"       element={<HealthCheckAgent />} />
    <Route path="/insights"    element={<InsightsHistory />} />
    <Route path="/admin"       element={<AdminPanel />} />
    <Route path="*"            element={<Navigate to="/" replace />} />
  </Routes>
</BrowserRouter>
```

Auth gating: if `user === null` → render `<Login />` before `<BrowserRouter>`.

---

### 6.2 Data Fetching Pattern (all pages)

```js
useEffect(() => {
  const load = async () => {
    setLoading(true)
    try {
      const data = await api.get('/resource')
      setData(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }
  load()
}, [])   // empty array = run once on mount
```

Dashboard uses `Promise.all()` to parallel-fetch two endpoints in a single effect.

---

### 6.3 `useDebounceClosure` Hook

```js
function useDebounceClosure(fn, delay) {
  const timerRef = useRef(null)           // closed over by inner function
  return useCallback((...args) => {
    clearTimeout(timerRef.current)        // cancel previous timer (closure)
    timerRef.current = setTimeout(() => fn(...args), delay)
  }, [fn, delay])
}
```

Used in `Transactions.jsx` to debounce the search input filter.

---

### 6.4 SSE Streaming (`HealthCheckAgent.jsx`)

```js
const source = new EventSource('/api/v1/ai/stream')
source.onmessage = (e) => {
  const { token } = JSON.parse(e.data)
  // defer state update to macro-task queue — prevents UI freeze
  scheduleNonBlockingUpdate(() => setStreamingText(prev => prev + token))
}
source.addEventListener('done', () => source.close())
```

---

## 7. Key Design Patterns

| Pattern | Where used | Purpose |
|---------|-----------|---------|
| Repository pattern | `dbClient.js` | Abstracts SQL queries from route handlers |
| Service layer | `services/` | Business logic isolated from HTTP layer |
| Middleware chain | `app.js` + `middleware/` | Cross-cutting concerns (auth, rate limit, errors) |
| Embed vs Reference | `mongoModels.js` | Optimal MongoDB document design |
| Structured output contract | `llmService.js` | Consistent LLM response shape for consumers |
| Graceful fallback | `llmService.js` + `db/mongoModels.js` | App runs without API key or MongoDB |
| Closure | `useDebounceClosure.js` | Stateful debounce without global variables |
| Event loop deferral | `eventLoopDemo.js` | Non-blocking UI updates during SSE streaming |
