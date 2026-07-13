# Testing Guide

Use this checklist to validate the project **before pushing to GitHub**.

---

## Prerequisites

```bash
# From repo root
cd demo-playwright-tests && npm install && npx playwright install chromium
cd ../release-readiness-mcp && npm install && npm run build
```

---

## 1. Playwright demo tests

```bash
cd demo-playwright-tests
npm test
```

### Expected behavior (by design)

| Result | Count | Notes |
|--------|-------|-------|
| Passed | 2 | login smoke + API test |
| Failed | 1 | `login-failure.spec.ts` (intentional) |
| Flaky | 1 | `flaky.spec.ts` (intentional) |
| Skipped | 1 | `skipped.spec.ts` |

Playwright exits with code **1** — that is expected.

### Verify artifact

```bash
test -f reports/playwright-report.json && echo "report ok"
```

---

## 2. MCP server build & unit tests

```bash
cd release-readiness-mcp
npm run build
npm test          # runs unit-tests/
```

### Expected

```text
Test Files  8 passed (8)
Tests      19 passed (19)
```

Covers: release scoring, path resolution, RAG chunking/search, agent go/no-go logic, full agent orchestration.

---

## 3. MCP smoke test

```bash
npm run smoke
```

### Expected

```text
smoke ok: score=55 status=FAIL tests=25
```

Uses the bundled sample report in `release-readiness-mcp/reports/`.

---

## 4. RAG knowledge index

```bash
npm run index-knowledge
```

### Expected

```text
knowledge index built: chunks=32 model=local-tfidf-v1 path=resources/knowledge-index.json
```

### Search test

```bash
npm run search-knowledge -- "login banner failure"
```

### Expected

Top results should cite:

- `resources/knowledge/runbooks/login-banner-failure.md`
- Related smoke policy runbook

---

## 5. AI Release Review Agent (Phase 2)

```bash
npm run agent:release-review -- --release-version 1.4.0
```

### Expected highlights

| Field | Typical value |
|-------|---------------|
| Score | 83/100 (with live demo report) |
| Status | WARNING |
| Go / No-Go | GO WITH CAUTION |
| RAG matches | flaky + login failure runbooks cited |
| JSON artifact | `reports/release-review.json` |

### JSON output

```bash
npm run agent:release-review -- --release-version 1.4.0 --json
```

### Optional: run Playwright first

```bash
npm run agent:release-review -- --run-tests --release-version 1.4.0
```

---

## 6. Cursor MCP integration

### Restart MCP

After code changes:

1. **Cursor Settings** → **MCP**
2. Restart `release-readiness` server (or fully quit Cursor)

### Chat prompts to try

```text
Analyze release readiness
Search release knowledge for "flaky inventory test"
Run release review for version 1.4.0
Check GitHub release signals
Generate release report
```

### Success indicators

| Prompt | Good sign |
|--------|-----------|
| Analyze release readiness | Score + WARNING/FAIL + QA gates |
| Search release knowledge | Runbook citations with scores |
| Run release review | Full agent report with RAG matches |
| Check GitHub release signals | `Source: live` (if token configured) |

---

## 7. CI validation (after push)

Open: `https://github.com/auinnovationsllc/Release-Readiness-MCP/actions`

### Expected jobs

| Job | Result |
|-----|--------|
| Playwright tests | Pass (report generated; test exit code 1 is tolerated) |
| MCP server build | Pass (build, unit tests, smoke, RAG, agent) |

---

## Troubleshooting

### `Report file not found`

Ensure `PLAYWRIGHT_PROJECT_PATH` in `~/.cursor/mcp.json` points to `demo-playwright-tests`, then restart MCP.

### Playwright browser missing

```bash
cd demo-playwright-tests && npx playwright install chromium
```

### GitHub signals show `Source: mock`

Set `GITHUB_TOKEN`, `GITHUB_OWNER`, and `GITHUB_REPO` in MCP config.

### RAG returns no results

```bash
cd release-readiness-mcp && npm run index-knowledge
```

---

## Quick pre-push checklist

- [ ] `npm test` passes in `release-readiness-mcp` (19 tests)
- [ ] `npm run smoke` succeeds
- [ ] `npm run index-knowledge` builds 32 chunks
- [ ] `npm run search-knowledge -- "flaky inventory"` returns runbook hits
- [ ] `npm run agent:release-review` produces Go/No-Go report
- [ ] Cursor MCP restarted and `Analyze release readiness` works
- [ ] `demo-playwright-tests/reports/playwright-report.json` exists after `npm test`
