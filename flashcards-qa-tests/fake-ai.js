const fakeCards = [
  { question: 'What does GET do?', answer: 'GET reads data.' },
  { question: 'What does POST do?', answer: 'POST creates data.' },
  { question: 'What does 404 mean?', answer: '404 means not found.' },
];

const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type, authorization',
  'access-control-allow-methods': 'POST, OPTIONS',
};

async function fakeGenerateCards(page) {
  await page.route('**/generate', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }
    await route.fulfill({
      status: 200,
      headers: corsHeaders,
      contentType: 'application/json',
      body: JSON.stringify({ cards: fakeCards }),
    });
  });
}

const fakeErrors = {
  timeout: {
    status: 504,
    message: 'The AI is taking too long, or the internet connection failed. Please try again.',
  },
  rateLimit: {
    status: 429,
    message: 'The free AI limit has been reached for now. Please wait a minute and try again.',
  },
  bothDown: {
    status: 502,
    message: 'The AI could not make cards right now. Please try again.',
  },
};

async function fakeGenerateError(page, errorName) {
  const fake = fakeErrors[errorName];
  await page.route('**/generate', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }
    await route.fulfill({
      status: fake.status,
      headers: corsHeaders,
      contentType: 'application/json',
      body: JSON.stringify({ error: fake.message }),
    });
  });
}

module.exports = { fakeCards, fakeGenerateCards, fakeErrors, fakeGenerateError };