import { APIRequestContext, test as base, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const tokenFile = path.resolve('.auth/auth-token.json');

export const authenticatedTest = base.extend<{ authenticatedRequest: APIRequestContext }>({
    authenticatedRequest: async ({ playwright }, use) => {
        const config = JSON.parse(fs.readFileSync(tokenFile, 'utf-8')) as {
            'auth-token'?: string;
        };
        const authToken = config['auth-token'];

        if (!authToken) {
            throw new Error(`No auth-token found in ${tokenFile}`);
        }

        const request = await playwright.request.newContext({
            baseURL: process.env.PW_API_URL || 'https://api.practicesoftwaretesting.com',
            extraHTTPHeaders: {
                Authorization: `Bearer ${authToken}`,
            },
        });

        await use(request);
        await request.dispose();
    },
});

export { expect };

