# Architecture

## End-to-end data flow

```text
Playwright tests (demo-playwright-tests)
        │
        ▼
reports/playwright-report.json
        │
        ▼
Release Readiness MCP (release-readiness-mcp)
        │
        ├── Scoring engine → PASS / WARNING / FAIL
        ├── GitHub API → blocking issues, CI failures
        ├── Jira API → critical/high bugs
        ├── Datadog API → error rate, SLO burn, incidents
        ├── RAG index → runbooks, RCA, release history
        ├── AI Agent → orchestrated Go/No-Go workflow
        └── Tools / Resources / Prompts → Cursor or CLI
```

## AI Release Review Agent flow

```text
run_release_review
    │
    ├─► load Playwright report
    ├─► calculateReleaseReadiness + QA gates
    ├─► enrichWithExternalSignals (GitHub/Jira/Datadog)
    ├─► reviewTestSuite (automation quality)
    ├─► searchKnowledge per failed/flaky test (RAG)
    └─► decideGoNoGo + executive summary + next steps
```

## MCP primitives

| Primitive | Count | Examples |
|-----------|-------|----------|
| **Tools** | 10 | `analyze_release_readiness`, `search_release_knowledge`, `run_release_review` |
| **Resources** | 7 | `resource://playwright-report`, `resource://release-knowledge-index` |
| **Prompts** | 3 | `release_go_no_go_review`, `qa_risk_assessment` |

## Layer separation

| Layer | Responsibility | Runs in |
|-------|----------------|---------|
| `src/scoring/` | Release score, flaky detection, suite quality | MCP, CLI, agent |
| `src/rag/` | Chunking, indexing, TF-IDF search | MCP, CLI, agent |
| `src/agent/` | Multi-step orchestration | MCP tool, CLI script |
| `src/tools/` | MCP transport wrappers | Cursor only |
| `scripts/` | CLI entry points | Terminal, CI |

## RAG knowledge sources

```text
resources/
├── qa-gates.md
├── release-history.json
├── knowledge/
│   ├── runbooks/          # Triage guides
│   └── rca/               # Postmortems
└── knowledge-index.json   # Generated embeddings
```

## Monorepo layout

```text
Release-Readiness-MCP/
├── demo-playwright-tests/     # Playwright E2E suite + JSON reports
├── release-readiness-mcp/     # MCP server + RAG + agent
├── docs/
│   ├── architecture.md        # This file
│   ├── mcp-setup.md           # Cursor configuration
│   ├── testing-guide.md       # Pre-push validation checklist
│   └── rag-and-agent.md       # RAG + agent deep dive
└── .github/workflows/         # CI: Playwright + MCP + RAG + agent
```

## CI pipeline

| Job | Steps |
|-----|-------|
| **Playwright tests** | Install browsers → run tests → verify JSON report → upload artifact |
| **MCP server build** | Build → unit tests → smoke → index knowledge → search test → run agent |

Both jobs run on every push to `main` and on pull requests.
