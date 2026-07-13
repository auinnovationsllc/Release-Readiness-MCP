# Unit Tests

Vitest unit and integration tests for the MCP server **business logic** (not Playwright E2E).

```bash
npm test
```

## Folder layout

| File | Layer | What it validates |
|------|-------|-------------------|
| `scoring.releaseReadiness.test.ts` | Scoring | Score math, status thresholds, external signal enrichment |
| `utils.reportPathResolution.test.ts` | Utils | Playwright report paths via `PLAYWRIGHT_PROJECT_PATH` |
| `rag.documentChunking.test.ts` | RAG | Markdown split into searchable chunks |
| `rag.knowledgeSearch.test.ts` | RAG | Query ranking and source-type filters |
| `rag.playwrightFailureExtraction.test.ts` | RAG | Failed/flaky tests → knowledge documents |
| `agent.goNoGoDecision.test.ts` | Agent | GO / GO WITH CAUTION / NO-GO rules |
| `agent.knowledgeQueryBuilder.test.ts` | Agent | RAG query construction from test failures |
| `agent.releaseReview.integration.test.ts` | Agent | Full release review workflow end-to-end |

## Naming convention

```text
{layer}.{feature}.test.ts
{layer}.{feature}.integration.test.ts   ← multi-component tests
```

**Note:** Playwright E2E tests live in `demo-playwright-tests/tests/`, not here.
