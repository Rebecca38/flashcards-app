# LearnEasy: Study Flashcards from Notes

Paste your study notes and the app turns them into flashcards using AI. You can edit the cards, save them to a deck, and study them one by one.

This repository has two parts: the app itself, and a QA aspect that tests it with manual tests and automated tests (unit tests and browser tests that use a fake AI). See [Testing](#testing).

**Live demo:** https://flashcards-app-wheat.vercel.app

**Walkthrough video:** https://drive.google.com/file/d/1JeMCKti66QEbcJi5xld9G8J3K6zmm_Rx/view?usp=sharing

The server runs on a free Render plan, so the first request after a period of no use can take about a minute while the server wakes up.

## What you can do

- Sign up and log in with an email and password (the password needs at least 8 characters with a capital letter, a lowercase letter, a number and a symbol)
- Create, open, rename and delete decks (click a deck to open it; only the owner of a deck can rename or delete it)
- Paste up to 1000 words of notes and click "Generate cards" to add 8 to 10 flashcards with AI; each card covers one idea with a short answer
- Edit the questions and answers, add a card, or delete a card with the trash icon; changes save by themselves (a deck can have up to 50 cards)
- Click "Start studying" to review a deck: click a card to flip it, move with the arrows (the page shows where you are, like 1 / 10), and fix a card with the pencil while you study
- See a finished page after the last card, with Restart and Back to deck
- See a "Still loading, thanks for your patience" message when the app is slow to answer
- Use it on a laptop or a phone

## Tech used

- React (built with Vite) for the website, hosted on Vercel
- Node.js and Express for the server (API), hosted on Render
- Neon (Postgres) for the database
- Google Gemini for the AI, with Groq as a backup
- Email and password login with a token (JWT)
- Testing: the Node.js test runner for unit tests and Playwright for browser tests

## How to run it on your computer

You need Node.js 18 or newer.

1. Get the code:

```
git clone https://github.com/Rebecca38/flashcards-app.git
cd flashcards-app
```

2. Start the server. In the `server` folder, copy `.env.example` to a new file named `.env`, fill in the values, then run:

```
cd server
npm install
node index.js
```

3. Start the website. Open a second terminal and run:

```
cd client
npm install
npm run dev
```

4. Open `http://localhost:5173` in your browser.

## Environment values

The server reads its secrets from `server/.env`. This file is never uploaded to GitHub. The file `server/.env.example` lists the names with placeholder values:

- `PORT`: the port the server uses (5000)
- `JWT_SECRET`: a long random text used to sign login tokens
- `DATABASE_URL`: the connection string from your Neon database
- `GEMINI_API_KEY`: a free key from Google AI Studio
- `GROQ_API_KEY`: a free key from Groq, used as the backup AI
- `CLIENT_URL`: the address of the website, so the live server accepts requests from it (not needed on your computer)

The keys and the database URL stay on the server and are never sent to the browser.

The website only needs one setting, `VITE_API_URL`, which is the address of the server. It is set in Vercel for the live site.

## How the AI part works

- The server asks Gemini first. If Gemini fails (busy, slow, or an error), it asks Groq instead.
- The server checks the AI reply before using it. If any card is incomplete, the whole reply is rejected.
- The page shows a clear message, and the main button changes to "Try again", for three cases: the AI is slow or the internet fails, the AI sends back a reply that cannot be read, and the free AI limit is reached.

## Saving cards

Cards save by themselves when you generate, edit, add or delete a card. Each save stores all the cards of the deck in one step: either every card is saved or none. If a save fails, the old cards are kept, so no half-finished data is stored. A card with only a question or only an answer is not saved until both sides are filled in. A deck can have up to 50 cards.

## Testing

The app is tested in two ways: by hand and with automated tests.

| Type | What it checks | Where it lives |
| --- | --- | --- |
| Manual tests | 12 test cases run by hand on the live site: sign up and log in, generate cards, edit cards, rename and delete decks, the offline message, studying a deck, the phone view, auto-save, the plus icons between cards, editing while studying, log out, and the AI error messages | [Test results sheet](https://docs.google.com/spreadsheets/d/1PS_uQZUTKqBvUrtOKMHLszcrX_PA1uyRXHtrMCT_OAE/edit?usp=sharing) |
| Unit tests (automated) | The code that reads the AI reply, including empty, broken and incomplete replies | `server/parseCards.test.js` |
| API tests (automated) | The server without a browser: signing up twice with the same email, a wrong password, a missing or changed token, and one user trying to open, change or delete another user's deck | `server/api-tests` |
| Browser tests (automated) | The Make flashcards page in a real Chrome window: fake AI cards show, and each AI error shows its own message and a "Try again" button | `flashcards-qa-tests/tests` |

The test numbers (AT-01, TC-06 and so on) come from the QA test plan: AT numbers are automated tests and TC numbers are manual test cases.

### Fake AI

The automated tests never call the real AI. The real AI gives a different answer every time, and errors such as a timeout or a rate limit cannot be made to happen on demand. So the tests use fixed fake replies:

- The unit tests read saved sample replies from `server/test-data`.
- The browser tests use Playwright to answer the page's "Generate cards" request with a fixed list of cards, or with one of the three AI errors (timeout, rate limit, both AIs down). The code is in `flashcards-qa-tests/fake-ai.js`.

### Run the unit tests

They use saved sample replies in `server/test-data`, so they need no API key. You need Node.js 18 or newer.

1. Install the server libraries (first time only):

```
cd server
npm install
```

2. Run the tests:

```
npm test
```

You should see 8 passing tests:
- AT-01: a good reply gives three clean cards in order
- a reply with extra text around the cards still works
- AT-04: a reply with a card missing its answer is rejected
- AT-04: a reply with an empty answer and a spaces-only answer is rejected
- AT-03: a reply with broken JSON is rejected
- AT-03: a reply that stops in the middle of a card is rejected
- AT-02: an empty reply is rejected
- AT-02: a reply with only spaces and blank lines is rejected

### Run the API tests

The API tests call the running server without a browser. They make fake users, so they must run on a separate test copy of the database, never on your real data.

1. In Neon, make a branch of your database for testing. Put its connection string in a new file named `server/.env.test`, as one line: `DATABASE_URL=` followed by the string. This file is never uploaded to GitHub.

2. Start the server on the test copy:

```
cd server
npm run start:test
```

3. Open a second terminal. Type a test password for the fake users (8 or more characters with a capital letter, a lowercase letter, a number and a symbol). Do not save it in a file:

Windows PowerShell:

```
cd server
$env:QA_PASSWORD = "a test password"
npm run test:api
```

Mac or Linux:

```
cd server
export QA_PASSWORD="a test password"
npm run test:api
```

You should see 8 passing tests: a check that the server answers, a check that a fake user can sign up, AT-05, AT-06.1, AT-06.2, AT-07, AT-08.1 and AT-08.2. If the server is not running, the tests stop with a clear message.

4. Delete the fake users from the test copy:

```
node cleanup-test-users.js
```

It deletes only users whose email starts with `qa-` and ends with `@example.test`, and only on the test copy.

### Run the browser tests

The browser tests use Playwright. They log in to the app on your computer with a test account, so the server and the website must be running (see "How to run it on your computer"). They never call the real AI.

1. Install the tools (first time only):

```
cd flashcards-qa-tests
npm install
npx playwright install chromium
```

2. Give the tests your test account. Type these in the terminal. Do not save them in a file:

Windows PowerShell:

```
$env:QA_EMAIL = "your test account email"
$env:QA_PASSWORD = "your test account password"
```

Mac or Linux:

```
export QA_EMAIL="your test account email"
export QA_PASSWORD="your test account password"
```

3. Run the tests. A Chrome window opens and you can watch:

```
npx playwright test
```

You should see 2 passing tests. The first test makes a new deck named "QA fake AI deck" on the test account; delete it afterwards from the page that lists all decks.