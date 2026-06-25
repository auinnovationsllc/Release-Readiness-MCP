# QA Gates

These gates define minimum quality standards before a release can proceed.

## Automation Standards

- No XPath selectors in test code
- No `waitForTimeout` usage (use Playwright auto-waiting instead)
- Minimum 1 assertion per test
- Tests must include tags (`@smoke`, `@regression`, or `@critical`)

## Release Standards

- Smoke tests must pass
- No critical failures allowed
- Flaky test count must be below 3
- Release readiness score must be >= 75
