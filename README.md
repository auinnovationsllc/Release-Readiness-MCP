# Release Readiness MCP — Portfolio Demo

A monorepo demonstrating **AI-driven QA governance** with the [Model Context Protocol (MCP)](https://modelcontextprotocol.io): Playwright automation, release scoring, GitHub integration, and CI.

## Repository structure

```text
Release-Readiness-MCP/
├── demo-playwright-tests/     # Playwright E2E suite + JSON reports
├── release-readiness-mcp/     # MCP server (Tools, Resources, Prompts)
├── docs/                      # Setup and architecture guides
├── .github/workflows/         # CI: Playwright + MCP build
└── README.md                  # You are here
```

## Quick start

### 1. Install dependencies

```bash
cd demo-playwright-tests && npm install && npx playwright install
cd ../release-readiness-mcp && npm install && npm run build
```

### 2. Run Playwright tests

```bash
cd demo-playwright-tests
npm test
```

This generates `reports/playwright-report.json` for the MCP server to analyze.

### 3. Connect MCP in Cursor

See [docs/mcp-setup.md](docs/mcp-setup.md) for the full `~/.cursor/mcp.json` configuration.

### 4. Try in Cursor chat

```text
Check GitHub release signals
Analyze release readiness
Generate release report
```

## What this demonstrates

| Capability | Location |
|------------|----------|
| Playwright automation (POM, fixtures, flaky/failing demos) | `demo-playwright-tests/` |
| MCP Tools (analyze, detect flaky, review suite, report, check signals) | `release-readiness-mcp/src/tools/` |
| MCP Resources (reports, QA gates, GitHub/Jira/Datadog signals) | `release-readiness-mcp/src/resources/` |
| MCP Prompts (Go/No-Go, risk assessment) | `release-readiness-mcp/src/prompts/` |
| GitHub connector (blocking issues, CI failures) | `release-readiness-mcp/src/connectors/githubConnector.ts` |
| Release scoring & QA gates | `release-readiness-mcp/src/scoring/` |

## Documentation

- [MCP setup in Cursor](docs/mcp-setup.md)
- [Architecture overview](docs/architecture.md)

## License

MIT
