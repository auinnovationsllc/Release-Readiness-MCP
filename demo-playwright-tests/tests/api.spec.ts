import { expect, test } from '@playwright/test';

const JSON_PLACEHOLDER_BASE_URL = 'https://jsonplaceholder.typicode.com';

test.describe('JSONPlaceholder API', { tag: '@api' }, () => {
  test('GET /posts/1 returns expected payload', { tag: '@regression' }, async ({ request }) => {
    const response = await request.get(`${JSON_PLACEHOLDER_BASE_URL}/posts/1`);

    expect(response.status()).toBe(200);

    const body = await response.json();

    expect(body).toMatchObject({
      userId: 1,
      id: 1,
      title: expect.any(String),
      body: expect.any(String),
    });
    expect(body.title.length).toBeGreaterThan(0);
    expect(body.body.length).toBeGreaterThan(0);
  });
});
