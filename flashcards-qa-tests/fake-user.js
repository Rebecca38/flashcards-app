const { expect } = require('@playwright/test');

// Makes a new fake user (qa-...@example.test) by signing up on the page.
// The password comes from QA_PASSWORD, typed in the Terminal. It is never saved in a file.
async function signUpFakeUser(page, name) {
  const password = process.env.QA_PASSWORD;
  if (!password) {
    throw new Error('Set QA_PASSWORD in the Terminal first.');
  }
  const email = 'qa-' + Date.now() + '-' + name + '@example.test';

  await page.goto('/signup');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(page.getByRole('heading', { name: 'Study decks' })).toBeVisible();

  return email;
}

module.exports = { signUpFakeUser };