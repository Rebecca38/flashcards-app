const { test, expect } = require('@playwright/test');
const { fakeGenerateCards } = require('../fake-ai');

test('the fake AI cards show on the Make flashcards page', async ({ page }) => {
  const email = process.env.QA_EMAIL;
  const password = process.env.QA_PASSWORD;
  if (!email || !password) {
    throw new Error('Set QA_EMAIL and QA_PASSWORD in the Terminal first.');
  }

  await fakeGenerateCards(page);

  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: 'Study decks' })).toBeVisible();

  const deckName = 'QA fake AI deck ' + Date.now();
  await page.getByLabel('New deck name').fill(deckName);
  await page.getByRole('button', { name: 'Add deck' }).click();
  await page.getByText(deckName).click();

  await page.locator('textarea').first().fill('GET reads data. POST creates data. 404 means not found.');
  await page.getByRole('button', { name: 'Generate cards' }).click();

  await expect(page.getByText('3 cards')).toBeVisible();
  await expect(page.locator('textarea').nth(1)).toHaveValue('What does GET do?');
});