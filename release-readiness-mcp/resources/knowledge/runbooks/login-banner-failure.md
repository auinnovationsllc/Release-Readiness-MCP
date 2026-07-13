# Login Banner Failure Runbook

## Symptom
The inventory page title assertion fails because the page shows `Products` instead of `Welcome to the Store`.

## Likely Cause
This is an intentional regression demo in `login-failure.spec.ts`.
The application under test changed or never matched the expected banner text.

## Triage Steps
1. Open the Sauce Demo inventory page after login.
2. Inspect `[data-test="title"]` and compare actual text with expected copy.
3. Confirm whether the expected banner is still a valid product requirement.

## Release Guidance
- Treat as a regression failure, not a flaky issue.
- Smoke tests must still pass before release.
- Update the test expectation only if product copy intentionally changed.

## Related QA Gate
Release readiness score must be >= 75, and failed regression tests reduce the score by 10 points each.
