# Release Readiness MCP

A portfolio-quality **Model Context Protocol (MCP)** server that demonstrates **Tools**, **Resources**, and **Prompts** while solving a real **QA Governance and Release Readiness** problem.

Built with TypeScript, Node.js, `@modelcontextprotocol/sdk`, and Zod. Fully local — no paid APIs, no LLM API keys required.

---

## What is MCP?

The **Model Context Protocol (MCP)** is an open standard for connecting AI applications to external data and tools. An MCP server exposes capabilities that AI clients (Cursor, Claude Desktop, etc.) can discover and use.

This project demonstrates all three core MCP server primitives:

| Primitive | What it does | Analogy |
|-----------|-------------|---------|
| **Tools** | Execute actions and return results | API endpoints the AI can call |
| **Resources** | Expose read-only data for context | Files or databases the AI can read |
| **Prompts** | Pre-built conversation templates | Reusable prompt workflows |

---

## Tools vs Resources vs Prompts

### Tools — "Do something"
Tools are **executable functions**. The AI calls them with parameters and gets back structured results.

Example: `analyze_release_readiness` reads a Playwright report, calculates a score, and returns PASS/WARNING/FAIL.

### Resources — "Read something"
Resources are **read-only data sources** the AI can attach to its context before reasoning.

Example: `resource://playwright-report` exposes the latest test results JSON.

### Prompts — "Guide the conversation"
Prompts are **reusable templates** that pre-structure an LLM conversation with the right context and instructions.

Example: `release_go_no_go_review` injects the Playwright report + QA gates and asks for an executive Go/No-Go decision.

---

## MCP Tools (10)

| Tool | Purpose |
|------|---------|
| `analyze_release_readiness` | Calculate release score (0–100), status, risks, and recommendation |
| `run_playwright_tests` | Execute Playwright tests and generate latest JSON report |
| `detect_flaky_tests` | Identify flaky tests, count, names, and risk level |
| `review_test_suite` | Scan test files for quality violations (XPath, waitForTimeout, etc.) |
| `generate_release_report` | Generate executive QA signoff report with Go/No-Go |
| `check_github_release_signals` | Open release-blocker issues and recent CI/deployment failures |
| `check_jira_release_signals` | Unresolved critical and high-priority Jira bugs |
| `check_datadog_release_signals` | Production error rate, SLO burn, and active incidents |
| `search_release_knowledge` | RAG search over runbooks, RCA notes, release history, and failures |
| `run_release_review` | Multi-step AI agent: readiness + signals + RAG + Go/No-Go report |

---

## MCP Resources (7)

| URI | Source | Purpose |
|-----|--------|---------|
| `resource://playwright-report` | `reports/playwright-report.json` | Latest Playwright test results |
| `resource://qa-gates` | `resources/qa-gates.md` | QA governance rules and release gates |
| `resource://release-history` | `resources/release-history.json` | Historical release scores |
| `resource://github-release-signals` | GitHub API | Blocking issues and CI failures |
| `resource://jira-release-signals` | Jira API | Open critical/high bugs |
| `resource://datadog-release-signals` | Datadog API | Error rate, SLO burn, incidents |
| `resource://release-knowledge-index` | `resources/knowledge-index.json` | RAG index metadata (chunk count, sources) |

---

## MCP Prompts (3)

| Prompt | Purpose |
|--------|---------|
| `release_go_no_go_review` | Executive Go/No-Go deployment recommendation |
| `qa_risk_assessment` | Risk table with severity and mitigation steps |
| `automation_quality_review` | Automation framework quality review against QA standards |

---

## Project Structure

```text
release-readiness-mcp/
├── src/
│   ├── index.ts                 # MCP server entrypoint
│   ├── tools/                   # 10 MCP tools
│   ├── resources/               # 7 MCP resources
│   ├── prompts/                 # 3 MCP prompts
│   ├── rag/                     # Local RAG indexing + retrieval
│   ├── agent/                   # Multi-step release review orchestrator
│   ├── constants/               # Shared MCP resource URIs
│   ├── connectors/              # Data connectors (Playwright, GitHub, Jira, Datadog)
│   ├── scoring/                 # Release scoring, flaky detection, suite quality
│   ├── types/                   # TypeScript interfaces
│   └── utils/                   # Path resolution, formatting helpers
├── reports/
│   ├── playwright-report.json   # Sample Playwright JSON report
│   └── sample-report.json       # Legacy summary-only report
├── resources/
│   ├── qa-gates.md              # QA governance rules
│   ├── release-history.json     # Historical release data
│   ├── knowledge/               # Runbooks and RCA notes for RAG
│   └── knowledge-index.json     # Generated local embedding index
├── unit-tests/                  # Vitest unit + integration tests (npm test)
├── scripts/                     # CLI: smoke, index-knowledge, release-agent
├── src/config/defaults.ts       # Default Playwright project + report paths
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

---

## Scoring Logic

Start at **100**, subtract:

- `failed × 10`
- `flaky × 5`
- `skipped × 2`
- `criticalFailed × 20`

Status thresholds:

- `≥ 90` → **PASS**
- `≥ 75` → **WARNING**
- `< 75` → **FAIL**

QA gates are also evaluated (critical failures, smoke tests, flaky count, minimum score).

---

## RAG Knowledge Layer

The MCP server includes a **local RAG index** over QA runbooks, RCA notes, release history, QA gates, and Playwright failure patterns.

| Command | Purpose |
|---------|---------|
| `npm run index-knowledge` | Build `resources/knowledge-index.json` |
| `npm run search-knowledge -- "flaky inventory test"` | CLI search against the index |
| `search_release_knowledge` | MCP tool for agent/chat retrieval |

Embeddings use a local TF-IDF model (`local-tfidf-v1`) — no API keys required.

Example in Cursor chat:

```text
Search release knowledge for "login banner failure"
Analyze release readiness
```

Use RAG results to answer questions like: *"Have we seen this failure before?"*

---

## AI Release Review Agent (Phase 2)

The `run_release_review` tool and CLI agent orchestrate the full release workflow:

```text
1. Optional: run Playwright tests
2. Analyze release readiness
3. Check GitHub/Jira/Datadog signals
4. Review automation suite quality
5. RAG search for each failed/flaky test
6. Produce Go / No-Go report with next steps
```

CLI:

```bash
npm run agent:release-review
npm run agent:release-review -- --release-version 1.4.0 --json
```

Cursor chat:

```text
Run release review for version 1.4.0
```

The agent reuses the same business logic as MCP tools and can run in CI via:

```bash
npm run agent:release-review -- --fail-below-score 75
```

---

## Installation

1. Install Node.js 18+
2. Install dependencies:

```bash
npm install
```

3. Build and test:

```bash
npm run build
npm test
```

---

## Run Locally

Development (TypeScript directly):

```bash
npm run dev
```

Production (compiled):

```bash
npm run start
```

---

## MCP Config (Cursor / Claude Desktop)

Add to `~/.cursor/mcp.json` or Claude Desktop config:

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
        "PLAYWRIGHT_PROJECT_PATH": "/ABSOLUTE/PATH/TO/Release-Readiness-MCP/demo-playwright-tests",
        "PLAYWRIGHT_REPORT_PATH": "reports/playwright-report.json"
      }
    }
  }
}
```

**Important:** MCP tools resolve **relative** `reportPath` values from `process.cwd()` (the `cwd` field above). Set `cwd` to your Playwright project so `reports/playwright-report.json` points at your real report.

Restart Cursor after config changes.

---

## Report Path Resolution

`analyze_release_readiness` accepts an optional `reportPath` input:

| Input | Resolved from |
|-------|---------------|
| `reports/playwright-report.json` | `process.cwd()` + relative path |
| `/Users/you/project/reports/playwright-report.json` | Used as-is (absolute) |
| *(omitted)* | Defaults to `reports/playwright-report.json` relative to `process.cwd()` |

The tool output includes both **Report requested** and **Report resolved** so you can verify the exact file analyzed.

If the file does not exist, the tool returns:

```text
Report file not found: /absolute/path/you/expected.json
```

Debug logs are written to **stderr** (visible in MCP server output):

```text
[release-readiness-mcp] loadPlaywrightReport requested="..." resolved="..." cwd="..."
```

### Examples

Relative path (requires `cwd` in MCP config to point at your Playwright project):

```text
Analyze release readiness with reportPath "reports/playwright-report.json"
```

Absolute path (works regardless of `cwd`):

```text
Analyze release readiness with reportPath "/ABSOLUTE/PATH/TO/Release-Readiness-MCP/demo-playwright-tests/reports/playwright-report.json"
```

Bundled sample (only when `cwd` is the MCP server project and no path is passed):

```text
Analyze release readiness
```

---

## Example User Requests

Try these in Cursor chat after connecting the MCP server:

```text
Analyze release readiness
```

```text
Search release knowledge for "flaky inventory test"
```

```text
Run release review for version 1.4.0
```

```text
Generate release report
```

```text
Review test suite
```

```text
Detect flaky tests in the latest Playwright report
```

```text
Perform QA risk assessment
```

```text
Run the release_go_no_go_review prompt for version 1.3.0
```

```text
Review automation quality against QA gates
```

---

## External Integrations

| Connector | Env vars | Status |
|-----------|----------|--------|
| GitHub | `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO` | Live API with mock fallback |
| Jira | `JIRA_BASE_URL`, `JIRA_EMAIL`, `JIRA_API_TOKEN`, `JIRA_PROJECT_KEY` | Live API with mock fallback |
| Datadog | `DATADOG_API_KEY`, `DATADOG_APP_KEY`, `DATADOG_SITE` | Live API with mock fallback |
| Playwright execution | `PLAYWRIGHT_PROJECT_PATH` | Real `npx playwright test` |

Copy `.env.example` to `.env` when connecting real services.

Default Playwright paths are configured in `src/config/defaults.ts`:

- `PLAYWRIGHT_PROJECT_PATH` → monorepo `demo-playwright-tests` (sibling of this package)
- `PLAYWRIGHT_REPORT_PATH` → JSON report relative to `process.cwd()` (default: `reports/playwright-report.json`)

---

## Portfolio Highlights

This project demonstrates:

- **MCP architecture** — Tools, Resources, and Prompts in one server
- **QA Governance** — Release gates, scoring, and signoff workflows
- **AI Operations** — Agent-ready structured outputs for LLM consumption
- **Release Management** — Go/No-Go decisions with risk assessment
- **Agentic AI** — Multi-step release review agent with RAG citations
- **RAG** — Local knowledge retrieval over QA runbooks and release history
- **Clean TypeScript** — Separation of concerns, Zod validation, beginner-friendly code

---

## Documentation

- [MCP setup in Cursor](../docs/mcp-setup.md)
- [Architecture overview](../docs/architecture.md)
- [RAG & AI Agent guide](../docs/rag-and-agent.md)
- [Testing guide (pre-push checklist)](../docs/testing-guide.md)

---

## License

MIT
