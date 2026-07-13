# Release Readiness MCP — Portfolio Demo

A monorepo demonstrating **AI-driven QA governance** with the [Model Context Protocol (MCP)](https://modelcontextprotocol.io): Playwright automation, release scoring, **RAG knowledge retrieval**, **multi-step AI agent**, GitHub integration, and CI.

## Repository structure

```text
Release-Readiness-MCP/
├── demo-playwright-tests/     # Playwright E2E suite + JSON reports
├── release-readiness-mcp/     # MCP server + RAG + AI agent
├── docs/                      # Setup, architecture, testing guides
├── .github/workflows/         # CI: Playwright + MCP + RAG + agent
└── README.md                  # You are here
```

## Quick start

### 1. Install dependencies

```bash
cd demo-playwright-tests && npm install && npx playwright install chromium
cd ../release-readiness-mcp && npm install && npm run build && npm run index-knowledge
```

### 2. Run Playwright tests

```bash
cd demo-playwright-tests
npm test
```

This generates `reports/playwright-report.json` for the MCP server to analyze.

### 3. Run the AI release agent (CLI)

```bash
cd release-readiness-mcp
npm run agent:release-review -- --release-version 1.4.0
```

### 4. Connect MCP in Cursor

See [docs/mcp-setup.md](docs/mcp-setup.md) for the full `~/.cursor/mcp.json` configuration.

### 5. Try in Cursor chat

```text
Analyze release readiness
Search release knowledge for "login banner failure"
Run release review for version 1.4.0
```

## What this demonstrates

| Capability | Location |
|------------|----------|
| Playwright automation (POM, fixtures, flaky/failing demos) | `demo-playwright-tests/` |
| MCP Tools (10 tools: analyze, RAG search, agent, signals) | `release-readiness-mcp/src/tools/` |
| MCP Resources (7 resources: reports, QA gates, knowledge index) | `release-readiness-mcp/src/resources/` |
| MCP Prompts (Go/No-Go, risk assessment) | `release-readiness-mcp/src/prompts/` |
| RAG knowledge layer (local TF-IDF embeddings) | `release-readiness-mcp/src/rag/` |
| AI Release Review Agent (multi-step orchestrator) | `release-readiness-mcp/src/agent/` |
| GitHub/Jira/Datadog connectors | `release-readiness-mcp/src/connectors/` |
| Release scoring & QA gates | `release-readiness-mcp/src/scoring/` |
| CI/CD pipeline | `.github/workflows/ci.yml` |

## Portfolio skills matrix

| Skill | Implementation |
|-------|----------------|
| **MCP** | 10 tools, 7 resources, 3 prompts |
| **RAG** | Local index over runbooks, RCA, release history, failures |
| **AI Agent** | `run_release_review` — 6-step orchestrated workflow |
| **Prompts** | Go/No-Go, risk assessment, automation quality review |
| **CI/CD** | Playwright + MCP build + RAG + agent on every push |

## Documentation

- [MCP setup in Cursor](docs/mcp-setup.md)
- [Architecture overview](docs/architecture.md)
- [RAG & AI Agent guide](docs/rag-and-agent.md)
- [Testing guide (pre-push checklist)](docs/testing-guide.md)

## License

MIT
