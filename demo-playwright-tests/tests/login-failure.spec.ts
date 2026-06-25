import users from '../data/users.json';
import { expect, test } from '../fixtures/base.fixture';

test.describe('Sauce Demo regression checks', { tag: '@regression' }, () => {
  test('inventory page shows expected welcome banner', { tag: '@regression' }, async ({
    loginPage,
    page,
  }) => {
    await loginPage.goto();
    await loginPage.login(
      users.standardUser.username,
      users.standardUser.password,
    );

    await expect(page).toHaveURL(/.*inventory\.html/);

    // Intentional failure for Release Readiness MCP demo
    await expect(page.locator('[data-test="title"]')).toHaveText(
      'Welcome to the Store',
    );
  });
});
