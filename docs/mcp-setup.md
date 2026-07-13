# MCP Setup in Cursor

## Prerequisites

- Node.js 18+
- Built MCP server: `cd release-readiness-mcp && npm run build`
- Knowledge index: `cd release-readiness-mcp && npm run index-knowledge`
- GitHub PAT (optional, for live GitHub signals)

## Cursor config

Add to `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "release-readiness": {
      "command": "node",
      "args": [
        "/ABSOLUTE/PATH/TO/Release-Readiness-MCP/release-readiness-mcp/dist/index.js"
      ],
      "cwd": "/ABSOLUTE/PATH/TO/Release-Readiness-MCP/demo-playwright-tests",
      "env": {
        "GITHUB_TOKEN": "ghp_your_token_here",
        "GITHUB_OWNER": "auinnovationsllc",
        "GITHUB_REPO": "Release-Readiness-MCP",
        "GITHUB_BLOCKING_LABEL": "release-blocker",
        "PLAYWRIGHT_PROJECT_PATH": "/ABSOLUTE/PATH/TO/Release-Readiness-MCP/demo-playwright-tests",
        "PLAYWRIGHT_REPORT_PATH": "reports/playwright-report.json",
        "KNOWLEDGE_INDEX_PATH": "resources/knowledge-index.json"
      }
    }
  }
}
```

Replace `/ABSOLUTE/PATH/TO/Release-Readiness-MCP` with your local clone path.

## Important

- **`PLAYWRIGHT_PROJECT_PATH`** resolves relative report paths — set it to `demo-playwright-tests`.
- **`GITHUB_TOKEN`** is optional — without it, GitHub signals fall back to mock data.
- **Jira** and **Datadog** env vars are also optional — connectors fall back to mock data when unset.
- Run `npm run index-knowledge` after cloning so RAG search works.
- Restart Cursor after changing `mcp.json`.

## Verify in Cursor chat

Try these prompts in order:

```text
Analyze release readiness
Search release knowledge for "flaky inventory test"
Run release review for version 1.4.0
Check GitHub release signals
Generate release report
```

### Expected results

| Prompt | Success indicator |
|--------|-------------------|
| Analyze release readiness | Score + status + QA gates |
| Search release knowledge | Runbook citations with scores |
| Run release review | Full agent report with RAG matches + Go/No-Go |
| Check GitHub release signals | `Source: live` when token is configured |

## All MCP tools (10)

| Tool | Purpose |
|------|---------|
| `analyze_release_readiness` | Score + risks + QA gates |
| `run_playwright_tests` | Execute Playwright suite |
| `detect_flaky_tests` | Flaky test analysis |
| `review_test_suite` | Automation quality scan |
| `generate_release_report` | Executive signoff report |
| `check_github_release_signals` | GitHub blockers + CI failures |
| `check_jira_release_signals` | Jira critical/high bugs |
| `check_datadog_release_signals` | Production error rate + incidents |
| `search_release_knowledge` | RAG search over runbooks and RCA |
| `run_release_review` | Full AI agent workflow |

See [rag-and-agent.md](rag-and-agent.md) for RAG and agent details.
See [testing-guide.md](testing-guide.md) for the full pre-push checklist.
