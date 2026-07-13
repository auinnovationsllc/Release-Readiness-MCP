# Smoke Test Policy

## Purpose
Smoke tests protect the minimum user journey required for a safe release.

## Required Behavior
- All `@smoke` tests must pass before release promotion.
- Smoke coverage should include login and a core inventory or checkout path.

## Failure Handling
1. Block release when any smoke test fails.
2. Create or update a release-blocker issue in GitHub.
3. Retrieve similar incidents from release knowledge before approving a hotfix.

## Portfolio Demo Note
In this repository, the login smoke test is expected to pass while a separate regression test intentionally fails for release-readiness analysis.
