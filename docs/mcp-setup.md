# MCP Setup in Cursor

## Prerequisites

- Node.js 18+
- Built MCP server: `cd release-readiness-mcp && npm run build`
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
        "GITHUB_OWNER": "akebacil",
        "GITHUB_REPO": "Release-Readiness-MCP",
        "GITHUB_BLOCKING_LABEL": "release-blocker",
        "PLAYWRIGHT_PROJECT_PATH": "/ABSOLUTE/PATH/TO/Release-Readiness-MCP/demo-playwright-tests",
        "PLAYWRIGHT_REPORT_PATH": "reports/playwright-report.json"
      }
    }
  }
}
```

Replace `/ABSOLUTE/PATH/TO/Release-Readiness-MCP` with your local clone path.

## Important

- **`cwd`** must point at `demo-playwright-tests` so relative report paths resolve correctly.
- **`GITHUB_TOKEN`** is optional — without it, GitHub signals fall back to mock data.
- **Jira** and **Datadog** env vars are also optional — connectors fall back to mock data when unset.
- Restart Cursor after changing `mcp.json`.

## Verify

In Cursor chat:

```text
Check GitHub release signals
Analyze release readiness with reportPath "reports/playwright-report.json"
```

Expected: `Source: live` when GitHub token is configured.
