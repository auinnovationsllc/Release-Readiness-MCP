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
        └── Tools / Resources / Prompts → Cursor agent
```

## MCP primitives

| Primitive | Examples |
|-----------|----------|
| **Tools** | `analyze_release_readiness`, `check_github_release_signals` |
| **Resources** | `resource://playwright-report`, `resource://github-release-signals` |
| **Prompts** | `release_go_no_go_review`, `qa_risk_assessment` |

## Monorepo layout

Both projects live in one GitHub repo so CI can run tests and the MCP server together, and the GitHub connector reads signals from the same repository.
