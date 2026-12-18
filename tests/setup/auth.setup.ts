
import { expect, test } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const apiBaseUrl = process.env.PW_API_URL || 'https://api.practicesoftwaretesting.com';
const tokenFile = path.resolve('.auth/auth-token.json');

test('Create an auth token when optional credentials are configured', { tag: '@setup' }, async ({ request }) => {
    test.skip(!process.env.PW_USERNAME || !process.env.PW_PASSWORD, 'Set PW_USERNAME and PW_PASSWORD to enable authenticated tests');

    const loginResponse = await request.post(`${apiBaseUrl}/users/login`, {
        data: {
            email: process.env.PW_USERNAME,
            password: process.env.PW_PASSWORD,
        },
    });
    expect(
        loginResponse.ok(),
        `Login failed (${loginResponse.status()}): ${await loginResponse.text()}`,
    ).toBeTruthy();

    const responseBody = await loginResponse.json() as { access_token?: string };
    expect(responseBody.access_token, 'Login response did not contain an access_token').toBeTruthy();

    fs.mkdirSync(path.dirname(tokenFile), { recursive: true });
    fs.writeFileSync(tokenFile, JSON.stringify({ 'auth-token': responseBody.access_token }, null, 2));
});
