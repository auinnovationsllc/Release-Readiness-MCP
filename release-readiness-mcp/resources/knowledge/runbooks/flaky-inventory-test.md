# Flaky Inventory Test Runbook

## Symptom
The inventory item count test fails on the first run and passes after Playwright retries.

## Likely Cause
The demo intentionally simulates flaky behavior by asserting `retryIndex > 0`.
This is useful for release-readiness scoring and flaky-risk analysis.

## Triage Steps
1. Confirm whether the failure only happens on the first attempt.
2. Review trace output from `test-results/` for timing or state issues.
3. Compare against recent flaky count in the Playwright JSON report.

## Release Guidance
- One flaky test is acceptable for this demo when the flaky gate limit is below 3.
- Quarantine the test if it flakes across multiple releases or environments.
- Do not block release solely for a known demo flaky test unless smoke coverage is impacted.

## Related QA Gate
Flaky test count must be below 3.
