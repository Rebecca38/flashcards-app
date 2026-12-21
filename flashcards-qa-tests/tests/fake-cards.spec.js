const { test, expect } = require('@playwright/test');
const { fakeGenerateCards } = require('../fake-ai');
const { signUpFakeUser } = require('../fake-user');

test('the fake AI cards show on the Make flashcards page', async ({ page }) => {
  await fakeGenerateCards(page);
  await signUpFakeUser(page, 'cards');

  const deckName = 'QA fake AI deck ' + Date.now();
  await page.getByLabel('New deck name').fill(deckName);
  await page.getByRole('button', { name: 'Add deck' }).click();
  await page.getByText(deckName).click();

  await page.locator('textarea').first().fill('GET reads data. POST creates data. 404 means not found.');
  await page.getByRole('button', { name: 'Generate cards' }).click();

  await expect(page.getByText('3 cards')).toBeVisible();
  await expect(page.locator('textarea').nth(1)).toHaveValue('What does GET do?');
});