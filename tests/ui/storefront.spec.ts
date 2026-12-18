import { expect, test } from '@playwright/test';

test.describe('Storefront UI', { tag: '@regression' }, () => {
    test('storefront home page loads', { tag: '@smoke' }, async ({ page }) => {
        const response = await page.goto('/');

        expect(response?.status()).toBe(200);
        await expect(page).toHaveTitle(/Toolshop/);
    });

    test('home navigation is visible', { tag: '@smoke' }, async ({ page }) => {
        await page.goto('/');

        await expect(page.getByTestId('nav-home')).toBeVisible();
        await expect(page.getByTestId('nav-categories')).toBeVisible();
    });

    test('product search controls are visible', { tag: '@smoke' }, async ({ page }) => {
        await page.goto('/');

        await expect(page.getByTestId('search-query')).toBeVisible();
        await expect(page.getByTestId('search-submit')).toBeVisible();
    });

    test('storefront displays product cards', async ({ page }) => {
        await page.goto('/');

        await expect(page.locator('a[data-test^="product-"]')).not.toHaveCount(0);
    });

    test('Hand Tools navigation opens its category page', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('nav-categories').click();
        await page.getByTestId('nav-hand-tools').click();

        await expect(page).toHaveURL(/\/category\/hand-tools/);
        await expect(page.getByTestId('page-title')).toBeVisible();
    });

    test('category page exposes sorting and eco-friendly filtering', async ({ page }) => {
        await page.goto('/category/hand-tools');

        await expect(page.getByTestId('sort')).toBeVisible();
        await expect(page.getByTestId('eco-friendly-filter')).toBeVisible();
    });

    test('Contact navigation opens the contact form', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('nav-contact').click();

        await expect(page).toHaveURL(/\/contact/);
        await expect(page.getByTestId('contact-submit')).toBeVisible();
    });

    test('contact form has name, email, subject, and message fields', async ({ page }) => {
        await page.goto('/contact');

        await expect(page.getByTestId('first-name')).toBeVisible();
        await expect(page.getByTestId('last-name')).toBeVisible();
        await expect(page.getByTestId('email')).toBeVisible();
        await expect(page.getByTestId('subject')).toBeVisible();
        await expect(page.getByTestId('message')).toBeVisible();
    });

    test('Sign in navigation opens the login route', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('nav-sign-in').click();

        await expect(page).toHaveURL(/\/auth\/login/);
    });

    test('Rentals navigation opens the rentals route', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('nav-categories').click();
        await page.getByTestId('nav-rentals').click();

        await expect(page).toHaveURL(/\/rentals/);
    });

    test('searching for a product filters the storefront results', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('search-query').fill('Hammer');
        await page.getByTestId('search-submit').click();

        await expect(page.locator('[data-test="product-name"]').filter({ hasText: /hammer/i }).first()).toBeVisible();
    });

    test('searching for an unknown product shows no matching products', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('search-query').fill('no-such-product-12345');
        await page.getByTestId('search-submit').click();

        await expect(page.getByTestId('search-result-count')).toContainText('0 products');
    });
});
