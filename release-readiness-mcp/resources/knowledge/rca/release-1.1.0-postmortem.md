# Release 1.1.0 Postmortem

## Summary
Release 1.1.0 scored 72/100 and was marked FAIL.

## What Happened
- Multiple regression failures reduced the readiness score below the release threshold.
- One flaky test added instability but was not the primary blocker.
- Smoke coverage remained partially healthy.

## Decision
Release was blocked until regression failures were resolved and the suite was rerun.

## Follow-up Actions
1. Triage failed regression tests before the next release candidate.
2. Review flaky tests for quarantine.
3. Compare the next release score against release history before signoff.

## Lesson Learned
A sub-75 readiness score should automatically trigger NO-GO even when only some suites fail.
