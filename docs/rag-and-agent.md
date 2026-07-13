# RAG & AI Release Agent

This document explains the **Retrieval-Augmented Generation (RAG)** layer and the **multi-step release review agent** added in Phase 1 and Phase 2.

---

## Why RAG and an agent?

| Layer | Problem it solves |
|-------|-------------------|
| **MCP Tools** | Execute actions (analyze report, check GitHub) |
| **RAG** | Answer *"Have we seen this failure before?"* with cited runbooks and RCA notes |
| **AI Agent** | Orchestrate the full release workflow automatically |

Together they demonstrate: **MCP + RAG + Agent + Prompts + CI/CD**.

---

## Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│                    AI Release Review Agent                   │
│  run_release_review (MCP tool) / npm run agent:release-review│
└───────────────┬─────────────────────────────────────────────┘
                │
    ┌───────────┼───────────┬──────────────┬────────────────┐
    ▼           ▼           ▼              ▼                ▼
 Playwright   Scoring    External       Suite           RAG
  report      engine      signals        quality        search
    │           │           │              │                │
    └───────────┴───────────┴──────────────┴────────────────┘
                              │
                              ▼
                    Go / No-Go + next steps
```

### Agent workflow (6 steps)

```text
1. Optional: run_playwright_tests
2. analyze_release_readiness (scoring + QA gates)
3. check_github/jira/datadog_release_signals
4. review_test_suite (automation quality)
5. search_release_knowledge (RAG per failed/flaky test)
6. decide Go / No-Go + executive summary + next steps
```

---

## RAG knowledge base

### Indexed sources

| Source | Type | Example |
|--------|------|---------|
| `resources/qa-gates.md` | qa-gates | Smoke tests must pass |
| `resources/release-history.json` | release-history | Release 1.1.0 scored 72 FAIL |
| `resources/knowledge/runbooks/*.md` | runbook | Flaky inventory triage |
| `resources/knowledge/rca/*.md` | rca | Release 1.1.0 postmortem |
| Playwright report failures | playwright-failure | Failed test name + error |

### Embeddings

- Model: `local-tfidf-v1` (TF-IDF vectors)
- No API keys required
- Index file: `resources/knowledge-index.json`
- Deterministic and CI-friendly

### Build the index

```bash
cd release-readiness-mcp
npm run index-knowledge
```

### Search from CLI

```bash
npm run search-knowledge -- "flaky inventory test"
```

### Search from Cursor

```text
Search release knowledge for "login banner failure"
```

---

## MCP surface

### Tool: `search_release_knowledge`

| Input | Description |
|-------|-------------|
| `query` | Natural language question |
| `limit` | Max results (1–10, default 3) |
| `sourceType` | Filter: runbook, rca, qa-gates, release-history, playwright-failure, all |

**Example output:**

```text
1. [runbook] login-banner-failure — Likely Cause (score: 0.37)
   Source: resources/knowledge/runbooks/login-banner-failure.md
   Excerpt: This is an intentional regression demo in login-failure.spec.ts...
```

### Resource: `resource://release-knowledge-index`

Returns index metadata: chunk count, model, sources, last generated timestamp.

### Tool: `run_release_review`

Runs the full agent workflow and returns an executive report with:

- Release score and status
- Go / No-Go decision
- External signals summary
- RAG knowledge matches per failed/flaky test
- Recommended next steps

---

## CLI agent

```bash
# Human-readable report
npm run agent:release-review -- --release-version 1.4.0

# JSON output + artifact
npm run agent:release-review -- --release-version 1.4.0 --json

# Run Playwright before analysis
npm run agent:release-review -- --run-tests

# CI gate: exit 1 if score below threshold
npm run agent:release-review -- --fail-below-score 75
```

### Output artifact

`reports/release-review.json` — machine-readable full agent result for CI or dashboards.

---

## Go / No-Go logic

| Condition | Decision |
|-----------|----------|
| All gates pass + status PASS | **GO** |
| All gates pass + status WARNING | **GO WITH CAUTION** |
| Any gate fails or status FAIL | **NO-GO** |

---

## Code layout

```text
release-readiness-mcp/src/
├── rag/                    # Core RAG (indexing + search)
│   ├── chunkDocument.ts
│   ├── indexKnowledge.ts
│   ├── searchKnowledge.ts
│   └── embedder/tfidfEmbedder.ts
├── agent/                  # Multi-step orchestrator
│   ├── releaseReviewAgent.ts
│   ├── decideGoNoGo.ts
│   ├── buildKnowledgeQueries.ts
│   └── formatReleaseReview.ts
└── tools/
    ├── searchReleaseKnowledge.ts   # MCP wrapper
    └── runReleaseReview.ts         # MCP wrapper
```

**Design rule:** Business logic lives in `src/rag/` and `src/agent/`. MCP tools are thin wrappers. CLI scripts reuse the same logic.

---

## Portfolio demo script (2–3 min)

1. **Run Playwright** — show intentional fail/flaky/skip
2. **Analyze release readiness** — score 83, WARNING
3. **Search release knowledge** — cite login-banner runbook
4. **Run release review** — full agent report with RAG + Go/No-Go
5. **Show CI** — GitHub Actions running Playwright + MCP + agent

### 60-second pitch

> "I built an MCP server for QA release governance. Playwright runs in CI, the MCP server scores readiness and pulls GitHub/Jira/Datadog signals. A local RAG index retrieves similar past failures and runbooks. An AI agent orchestrates the full workflow and produces a Go/No-Go report with citations — in Cursor or from the command line."

---

## Extending the knowledge base

Add markdown files under:

```text
resources/knowledge/runbooks/   # How to triage issues
resources/knowledge/rca/        # Postmortems and incident notes
```

Then rebuild:

```bash
npm run index-knowledge
```

No code changes required — new documents are picked up automatically.
