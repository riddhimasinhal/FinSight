# Contributing to FinSight

Thank you for contributing! This guide covers our branching model, commit conventions, and pull request process.

---

## Table of Contents

- [Branching Strategy](#branching-strategy)
- [Commit Message Conventions](#commit-message-conventions)
- [Pull Request Workflow](#pull-request-workflow)
- [Local Development Setup](#local-development-setup)
- [Running Tests](#running-tests)

---

## Branching Strategy

We follow a simplified **GitHub Flow** model.

```
main
 └── feature/<short-description>
 └── fix/<short-description>
 └── chore/<short-description>
 └── docs/<short-description>
```

### Branch naming rules

| Prefix | Use for |
|--------|---------|
| `feature/` | New features or enhancements |
| `fix/` | Bug fixes |
| `chore/` | Dependency updates, tooling, config changes |
| `docs/` | Documentation-only changes |

**Examples**

```bash
git checkout -b feature/export-transactions-csv
git checkout -b fix/budget-overspend-calculation
git checkout -b chore/upgrade-anthropic-sdk
git checkout -b docs/update-api-reference
```

### Rules

- **Never commit directly to `main`.** All changes go through pull requests.
- Keep branches short-lived. Merge and delete once the PR is approved.
- Rebase on `main` before opening a PR to keep history linear:
  ```bash
  git fetch origin
  git rebase origin/main
  ```

---

## Commit Message Conventions

We use the **Conventional Commits** specification. Every commit message must match:

```
<type>(<scope>): <subject>

[optional body]

[optional footer(s)]
```

### Types

| Type | Use for |
|------|---------|
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | Documentation only |
| `style` | Formatting, whitespace (no logic change) |
| `refactor` | Code change that neither fixes a bug nor adds a feature |
| `test` | Adding or updating tests |
| `chore` | Build process, dependency updates, tooling |
| `perf` | Performance improvement |

### Scopes (optional but encouraged)

`backend`, `frontend`, `db`, `auth`, `ai`, `rag`, `ci`

### Examples

```bash
# Feature with scope
git commit -m "feat(ai): add streaming SSE endpoint for real-time insights"

# Bug fix
git commit -m "fix(auth): resolve token expiry not refreshing on re-login"

# Breaking change — add ! and a BREAKING CHANGE footer
git commit -m "feat(db)!: migrate transactions table to PostgreSQL

BREAKING CHANGE: SQLite is no longer supported in production.
Run migrations before deploying."

# Chore
git commit -m "chore(deps): upgrade anthropic-sdk to 0.30.0"
```

### Rules

- Subject line: **imperative mood**, max **72 characters**, no trailing period.
- Body (optional): explain *why*, not *what*. Wrap at 72 characters.
- Reference issues in the footer: `Closes #42`, `Refs #17`.

---

## Pull Request Workflow

1. **Create a branch** from the latest `main`.

   ```bash
   git fetch origin
   git checkout -b feature/my-feature origin/main
   ```

2. **Make your changes.** Commit early and often following the conventions above.

3. **Run tests locally** before pushing (see [Running Tests](#running-tests)).

4. **Push your branch** and open a PR against `main`.

   ```bash
   git push -u origin feature/my-feature
   ```

5. **Fill in the PR template** — summary, testing notes, and any breaking changes.

6. **Address review feedback** by pushing additional commits. Do not force-push after review has started.

7. **Merge strategy**: Use **Squash and Merge** for feature branches to keep `main` history clean. Use **Merge Commit** only for release tags.

8. **Delete the branch** after merging.

### PR size guidelines

- Aim for PRs that can be reviewed in under 30 minutes.
- If a change touches more than ~400 lines across unrelated areas, consider splitting it.
- Draft PRs are welcome for early feedback — prefix the title with `[WIP]`.

---

## Local Development Setup

```bash
# 1. Clone the repo
git clone https://github.com/your-org/finsight.git
cd finsight

# 2. Install backend dependencies
cd backend && npm install

# 3. Install frontend dependencies
cd ../frontend && npm install

# 4. Configure environment
cp backend/.env.example backend/.env
# Edit .env — set ANTHROPIC_API_KEY, JWT_SECRET, etc.

# 5. Seed the database
cd backend && npm run seed

# 6. Start the services (run each in a separate terminal)
cd backend && npm run dev        # API on http://localhost:3001
cd frontend && npm run dev       # UI  on http://localhost:5173
```

---

## Running Tests

```bash
# Backend — unit + integration tests
cd backend
npm test

# Frontend — build check (no test runner configured yet)
cd frontend
npm run build
```

CI runs the same commands automatically on every push and PR. A failing CI build blocks merging.
