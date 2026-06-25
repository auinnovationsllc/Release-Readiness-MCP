# Architecture

## Data flow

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
        └── Tools / Resources / Prompts → Cursor agent
```

## MCP primitives

| Primitive | Examples |
|-----------|----------|
| **Tools** | `analyze_release_readiness`, `check_github_release_signals`, `check_jira_release_signals`, `check_datadog_release_signals` |
| **Resources** | `resource://playwright-report`, `resource://github-release-signals`, `resource://jira-release-signals` |
| **Prompts** | `release_go_no_go_review`, `qa_risk_assessment` |

## Monorepo layout

```text
Release-Readiness-MCP/
├── demo-playwright-tests/     # Playwright E2E suite + JSON reports
├── release-readiness-mcp/     # MCP server
├── docs/
└── .github/workflows/         # CI: Playwright + MCP build/test/smoke
```

Both projects live in one GitHub repo so CI can run tests and the MCP server together, and external connectors can read signals from the same repository.
