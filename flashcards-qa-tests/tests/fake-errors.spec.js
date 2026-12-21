const { test, expect } = require('@playwright/test');
const { fakeErrors, fakeGenerateError } = require('../fake-ai');

test('each fake AI error shows its own message and a Try again button', async ({ page }) => {
    const email = process.env.QA_EMAIL;
    const password = process.env.QA_PASSWORD;
    if (!email || !password) {
        throw new Error('Set QA_EMAIL and QA_PASSWORD in the Terminal first.');
    }

    await page.goto('/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page.getByRole('heading', { name: 'Study decks' })).toBeVisible();

    await page.getByText('QA empty deck').click();
    await page.locator('textarea').first().fill('GET reads data. POST creates data. 404 means not found.');

    for (const errorName of Object.keys(fakeErrors)) {
        await page.unroute('**/generate');
        await fakeGenerateError(page, errorName);
        await page.getByRole('button', { name: /Generate cards|Try again/ }).click();
        await expect(page.getByText(fakeErrors[errorName].message)).toBeVisible();
        await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
        await page.waitForTimeout(4000);
    }

    await expect(page.getByText('0 cards')).toBeVisible();
});