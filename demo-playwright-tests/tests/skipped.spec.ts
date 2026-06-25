import { test } from '../fixtures/base.fixture';

test.describe('Skipped demo scenarios', { tag: '@regression' }, () => {
  // Skipped intentionally — demonstrates skipped test status in MCP report analysis
  test.skip('checkout flow is not implemented in this demo project', { tag: '@regression' }, async () => {
    // Placeholder for a future end-to-end checkout scenario.
  });
});
