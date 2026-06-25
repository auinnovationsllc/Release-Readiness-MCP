import users from '../data/users.json';
import { expect, test } from '../fixtures/base.fixture';

test.describe('Flaky demo scenarios', { tag: '@flaky' }, () => {
  test.describe.configure({ retries: 2 });

  test('inventory item count stabilizes after retry', { tag: '@regression' }, async ({
    loginPage,
    inventoryPage,
  }) => {
    await loginPage.goto();
    await loginPage.login(
      users.standardUser.username,
      users.standardUser.password,
    );

    await inventoryPage.expectLoaded();

    const retryIndex = test.info().retry;

    // Simulates flaky classification for MCP analysis — fails on first run, passes on retry
    expect(
      retryIndex,
      'Simulates flaky classification for Release Readiness MCP demo',
    ).toBeGreaterThan(0);
  });
});
