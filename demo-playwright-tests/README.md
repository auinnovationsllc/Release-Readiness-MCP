# demo-playwright-tests

A beginner-friendly Playwright + TypeScript automation project designed for portfolio use and for feeding structured test results into the **Release Readiness MCP**.

This repo runs realistic UI and API checks against public demo sites — no paid APIs required.

## What is included

| Area | Purpose |
|------|---------|
| `pages/` | Page Object Model (`LoginPage`, `InventoryPage`) |
| `fixtures/` | Shared Playwright fixtures with page objects |
| `data/` | Test data (Sauce Demo credentials) |
| `tests/` | Passing, failing, skipped, API, and flaky-style demo tests |
| `reports/` | Generated JSON and HTML reports (gitignored) |

## Prerequisites

- [Node.js](https://nodejs.org/) 18+ (LTS recommended)
- npm (bundled with Node.js)

## Setup

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd demo-playwright-tests

# 2. Install dependencies
npm install

# 3. Install Playwright browsers
npx playwright install
```

## Run commands

```bash
# Run the full suite (JSON + HTML reports are generated automatically)
npm test

# Same as above — explicitly named for MCP workflows
npm run test:json

# Run tests and generate HTML report only
npm run test:html

# Open the HTML report in your browser
npm run show-report
```

After a run, reports are written to:

- **JSON:** `reports/playwright-report.json`
- **HTML:** `reports/html-report/`

Screenshots and traces are captured automatically on failure (`screenshot: only-on-failure`, `trace: retain-on-failure`).

## Test coverage overview

### Passing test — `@smoke`

**File:** `tests/login.spec.ts`

1. Opens [Sauce Demo](https://www.saucedemo.com/)
2. Logs in with `standard_user`
3. Validates the inventory page (URL, title, product list)

### Failing test — `@regression`

**File:** `tests/login-failure.spec.ts`

Logs in successfully, then asserts the wrong page title (`Welcome to the Store` instead of `Products`). This failure is **intentional** so the Release Readiness MCP can detect and score failed tests.

### Skipped test — `@regression`

**File:** `tests/skipped.spec.ts`

Uses `test.skip()` for a placeholder checkout scenario. Demonstrates how skipped tests appear in report analysis.

### API test — `@api`

**File:** `tests/api.spec.ts`

Uses Playwright's `request` fixture to call [JSONPlaceholder](https://jsonplaceholder.typicode.com/posts/1) and validates HTTP 200 plus response body fields.

### Flaky-style test — `@flaky`

**File:** `tests/flaky.spec.ts`

Tagged with `@flaky` and configured with retries. The test **fails on the first attempt** and **passes on retry** using a deterministic counter (not random). This simulates flaky-test classification for MCP analysis.

## Tags

Tests are organized with Playwright tags:

| Tag | Used in |
|-----|---------|
| `@smoke` | Happy-path login |
| `@regression` | Intentional failure + skipped demo |
| `@api` | JSONPlaceholder API check |
| `@flaky` | Retry-based flaky simulation |

Run a subset by tag:

```bash
npx playwright test --grep @smoke
npx playwright test --grep @api
```

## Connecting to Release Readiness MCP

The [Release Readiness MCP](https://cursor.com) analyzes local QA automation reports and scores release readiness.

**Workflow:**

1. Run the test suite:

   ```bash
   npm run test:json
   ```

2. Confirm the JSON report exists at `reports/playwright-report.json`.

3. In Cursor, use the **Release Readiness MCP** tool `analyze_release_readiness` with:

   ```json
   {
     "reportPath": "reports/playwright-report.json"
   }
   ```

   If your MCP workspace root differs, pass the absolute path to the report file.

The MCP reads Playwright-style JSON output and evaluates pass/fail/skip/flaky signals to produce a release readiness score and summary.

## Project structure

```
demo-playwright-app-tests/
├── data/
│   └── users.json
├── fixtures/
│   └── base.fixture.ts
├── pages/
│   ├── InventoryPage.ts
│   └── LoginPage.ts
├── tests/
│   ├── api.spec.ts
│   ├── flaky.spec.ts
│   ├── login-failure.spec.ts
│   ├── login.spec.ts
│   └── skipped.spec.ts
├── playwright.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

## Design choices

- **Page Object Model** keeps locators stable and tests readable
- **`data-test` attributes** on Sauce Demo elements for resilient selectors
- **No hard waits** — assertions use Playwright's auto-waiting `expect` API
- **Public sites only** — Sauce Demo (UI) and JSONPlaceholder (API)

## License

MIT
