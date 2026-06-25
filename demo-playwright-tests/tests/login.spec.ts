import users from '../data/users.json';
import { expect, test } from '../fixtures/base.fixture';

test.describe('Sauce Demo login', { tag: '@smoke' }, () => {
  test('standard user can log in and view inventory', { tag: '@smoke' }, async ({
    loginPage,
    inventoryPage,
  }) => {
    await loginPage.goto();
    await loginPage.login(
      users.standardUser.username,
      users.standardUser.password,
    );

    await inventoryPage.expectLoaded();
    await expect(inventoryPage.inventoryItems).toHaveCount(6);
  });
});
