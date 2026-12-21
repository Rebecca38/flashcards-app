const { test, expect } = require('@playwright/test');
const { fakeErrors, fakeGenerateError } = require('../fake-ai');
const { signUpFakeUser } = require('../fake-user');

test('each fake AI error shows its own message and a Try again button', async ({ page }) => {
    await signUpFakeUser(page, 'errors');

    const deckName = 'QA error deck ' + Date.now();
    await page.getByLabel('New deck name').fill(deckName);
    await page.getByRole('button', { name: 'Add deck' }).click();
    await page.getByText(deckName).click();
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