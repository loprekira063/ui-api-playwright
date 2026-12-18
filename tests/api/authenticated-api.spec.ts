import { authenticatedTest as test, expect } from '../../fixtures/login_fixture';

test.skip(
    !process.env.PW_USERNAME || !process.env.PW_PASSWORD,
    'Set PW_USERNAME and PW_PASSWORD to enable authenticated API tests',
);

test('authenticated requests can access the current-user endpoint', {
    tag: ['@regression', '@authenticated'],
}, async ({ authenticatedRequest }) => {
    const response = await authenticatedRequest.get('/users/me');

    expect(response.ok()).toBeTruthy();
});
