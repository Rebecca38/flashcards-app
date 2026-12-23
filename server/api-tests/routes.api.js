const { test, before } = require('node:test');
const assert = require('node:assert');

const BASE = 'http://localhost:5000';

// Stops all the tests with a clear message when the server is not running.
before(async () => {
    try {
        await fetch(BASE + '/health');
    } catch (err) {
        throw new Error('The server is not running. In the server folder, run npm run start:test, then run the API tests again.');
    }
});

// Makes a new fake user (qa-...@example.test) by calling the sign up route.
// The password comes from QA_PASSWORD, typed in the Terminal. It is never saved in a file.
async function signUpFake(name) {
    const password = process.env.QA_PASSWORD;
    if (!password) {
        throw new Error('Set QA_PASSWORD in the Terminal first.');
    }
    const email = 'qa-' + Date.now() + '-' + name + '@example.test';
    const res = await fetch(BASE + '/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });
    assert.strictEqual(res.status, 201);
    return { email, password };
}

// Logs a fake user in and gives back the token.
async function logInFake(user) {
    const res = await fetch(BASE + '/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, password: user.password }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    return data.token;
}

test('the server answers on /health', async () => {
    const res = await fetch(BASE + '/health');
    assert.strictEqual(res.status, 200);
});


test('a new fake user can sign up', async () => {
    const user = await signUpFake('check');
    assert.ok(user.email.endsWith('@example.test'));
});


test('AT-05: signing up twice with the same email is refused', async () => {
    const user = await signUpFake('twice');
    const res = await fetch(BASE + '/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, password: user.password }),
    });
    assert.strictEqual(res.status, 409);
    const data = await res.json();
    assert.strictEqual(data.error, 'That email is already registered.');
});


test('AT-06.1: logging in with a wrong password is refused', async () => {
    const user = await signUpFake('wrongpass');
    const res = await fetch(BASE + '/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, password: 'WrongPass1!' }),
    });
    assert.strictEqual(res.status, 401);
    const data = await res.json();
    assert.strictEqual(data.error, 'Wrong email or password.');
});


test('AT-06.2: an email with no account gets the same answer as a wrong password', async () => {
    const user = await signUpFake('nomatch');
    const tryLogin = (email, password) =>
        fetch(BASE + '/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });
    const wrongPassword = await tryLogin(user.email, 'WrongPass1!');
    const noAccount = await tryLogin('qa-nobody-' + Date.now() + '@example.test', user.password);
    assert.strictEqual(noAccount.status, wrongPassword.status);
    const a = await wrongPassword.json();
    const b = await noAccount.json();
    assert.strictEqual(b.error, a.error);
});


test('AT-07: the deck list is refused with no token and with a changed token', async () => {
    const noToken = await fetch(BASE + '/decks');
    assert.strictEqual(noToken.status, 401);
    assert.strictEqual((await noToken.json()).error, 'Please log in first.');

    const user = await signUpFake('token');
    const loginRes = await fetch(BASE + '/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, password: user.password }),
    });
    const { token } = await loginRes.json();
    assert.ok(token, 'login should give a token');

    const parts = token.split('.');
    parts[2] = (parts[2][0] === 'a' ? 'b' : 'a') + parts[2].slice(1);
    const changed = parts.join('.');

    const res = await fetch(BASE + '/decks', {
        headers: { Authorization: 'Bearer ' + changed },
    });
    assert.strictEqual(res.status, 401);
    assert.strictEqual((await res.json()).error, 'Your login has expired. Please log in again.');
});


test("AT-08.1: user B cannot open user A's deck", async () => {
    const userA = await signUpFake('a');
    const userB = await signUpFake('b');
    const tokenA = await logInFake(userA);
    const tokenB = await logInFake(userB);
    const asA = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tokenA };
    const asB = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tokenB };

    // User A makes a deck with one card.
    const made = await fetch(BASE + '/decks', {
        method: 'POST',
        headers: asA,
        body: JSON.stringify({ name: 'QA deck of user A' }),
    });
    assert.strictEqual(made.status, 201);
    const deck = await made.json();
    const saved = await fetch(BASE + '/decks/' + deck.id + '/cards', {
        method: 'POST',
        headers: asA,
        body: JSON.stringify({ cards: [{ question: 'Secret question?', answer: 'Secret answer' }] }),
    });
    assert.strictEqual(saved.status, 201);

    // User B asks for it and is refused, with no cards in the answer.
    const res = await fetch(BASE + '/decks/' + deck.id, { headers: asB });
    assert.strictEqual(res.status, 404);
    const data = await res.json();
    assert.strictEqual(data.error, 'Deck not found.');
    assert.strictEqual(data.cards, undefined);

    // User B's deck list does not show it either.
    const list = await fetch(BASE + '/decks', { headers: asB });
    const decks = await list.json();
    assert.strictEqual(decks.length, 0);

    // User A can still open it.
    const own = await fetch(BASE + '/decks/' + deck.id, { headers: asA });
    assert.strictEqual(own.status, 200);
});


test("AT-08.2: user B cannot change or delete user A's deck", async () => {
    const userA = await signUpFake('a2');
    const userB = await signUpFake('b2');
    const tokenA = await logInFake(userA);
    const tokenB = await logInFake(userB);
    const asA = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tokenA };
    const asB = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tokenB };

    // User A makes a deck with one card.
    const made = await fetch(BASE + '/decks', {
        method: 'POST',
        headers: asA,
        body: JSON.stringify({ name: 'QA deck of user A' }),
    });
    assert.strictEqual(made.status, 201);
    const deck = await made.json();
    const saved = await fetch(BASE + '/decks/' + deck.id + '/cards', {
        method: 'POST',
        headers: asA,
        body: JSON.stringify({ cards: [{ question: 'Secret question?', answer: 'Secret answer' }] }),
    });
    assert.strictEqual(saved.status, 201);

    // User B tries to rename it and is refused.
    const renamed = await fetch(BASE + '/decks/' + deck.id, {
        method: 'PATCH',
        headers: asB,
        body: JSON.stringify({ name: 'Changed by user B' }),
    });
    assert.strictEqual(renamed.status, 404);
    assert.strictEqual((await renamed.json()).error, 'Deck not found.');

    // User B tries to delete it and is refused.
    const deleted = await fetch(BASE + '/decks/' + deck.id, {
        method: 'DELETE',
        headers: asB,
    });
    assert.strictEqual(deleted.status, 404);
    assert.strictEqual((await deleted.json()).error, 'Deck not found.');

    // User A's deck is untouched: same name, same card.
    const own = await fetch(BASE + '/decks/' + deck.id, { headers: asA });
    assert.strictEqual(own.status, 200);
    const ownData = await own.json();
    assert.strictEqual(ownData.name, 'QA deck of user A');
    assert.strictEqual(ownData.cards.length, 1);
});


test('AT-17: a deck can hold 50 cards, and 51 cards are refused', async () => {
    const user = await signUpFake('limit');
    const token = await logInFake(user);
    const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token };

    const made = await fetch(BASE + '/decks', {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: 'QA limit deck' }),
    });
    assert.strictEqual(made.status, 201);
    const deck = await made.json();

    const makeCards = (count) =>
        Array.from({ length: count }, (_, i) => ({
            question: 'Question ' + (i + 1) + '?',
            answer: 'Answer ' + (i + 1),
        }));

    // 50 cards are saved.
    const fifty = await fetch(BASE + '/decks/' + deck.id + '/cards', {
        method: 'POST',
        headers,
        body: JSON.stringify({ cards: makeCards(50) }),
    });
    assert.strictEqual(fifty.status, 201);
    assert.strictEqual((await fifty.json()).saved, 50);

    // 51 cards are refused with the limit message.
    const fiftyOne = await fetch(BASE + '/decks/' + deck.id + '/cards', {
        method: 'POST',
        headers,
        body: JSON.stringify({ cards: makeCards(51) }),
    });
    assert.strictEqual(fiftyOne.status, 400);
    assert.strictEqual((await fiftyOne.json()).error, 'A deck can have up to 50 cards.');

    // The deck still has its 50 cards.
    const own = await fetch(BASE + '/decks/' + deck.id, { headers });
    assert.strictEqual(own.status, 200);
    assert.strictEqual((await own.json()).cards.length, 50);
});


test('AT-18: a deck can be saved with no cards', async () => {
    const user = await signUpFake('empty');
    const token = await logInFake(user);
    const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token };

    const made = await fetch(BASE + '/decks', {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: 'QA empty deck' }),
    });
    assert.strictEqual(made.status, 201);
    const deck = await made.json();

    // A new deck starts with no cards.
    const before = await fetch(BASE + '/decks/' + deck.id, { headers });
    assert.strictEqual((await before.json()).cards.length, 0);

    // Save one card, then save an empty list: the deck is accepted and ends up empty.
    const one = await fetch(BASE + '/decks/' + deck.id + '/cards', {
        method: 'POST',
        headers,
        body: JSON.stringify({ cards: [{ question: 'One card?', answer: 'Yes' }] }),
    });
    assert.strictEqual(one.status, 201);

    const empty = await fetch(BASE + '/decks/' + deck.id + '/cards', {
        method: 'POST',
        headers,
        body: JSON.stringify({ cards: [] }),
    });
    assert.strictEqual(empty.status, 201);
    assert.strictEqual((await empty.json()).saved, 0);

    const after = await fetch(BASE + '/decks/' + deck.id, { headers });
    assert.strictEqual(after.status, 200);
    assert.strictEqual((await after.json()).cards.length, 0);
});


test('AT-19: a save with an empty or spaces-only card side is refused and changes nothing', async () => {
    const user = await signUpFake('half');
    const token = await logInFake(user);
    const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token };

    const made = await fetch(BASE + '/decks', {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: 'QA half card deck' }),
    });
    assert.strictEqual(made.status, 201);
    const deck = await made.json();

    const save = (cards) =>
        fetch(BASE + '/decks/' + deck.id + '/cards', {
            method: 'POST',
            headers,
            body: JSON.stringify({ cards }),
        });

    // Two good cards are saved.
    const good = await save([
        { question: 'First question?', answer: 'First answer' },
        { question: 'Second question?', answer: 'Second answer' },
    ]);
    assert.strictEqual(good.status, 201);

    // A card with an empty answer is refused.
    const emptyAnswer = await save([
        { question: 'First question?', answer: 'First answer' },
        { question: 'Only a question?', answer: '' },
    ]);
    assert.strictEqual(emptyAnswer.status, 400);
    assert.strictEqual((await emptyAnswer.json()).error, 'Every card needs a question and an answer.');

    // A card with a spaces-only question is refused.
    const spaces = await save([{ question: '   ', answer: 'Only an answer' }]);
    assert.strictEqual(spaces.status, 400);
    assert.strictEqual((await spaces.json()).error, 'Every card needs a question and an answer.');

    // The deck still has its two good cards.
    const own = await fetch(BASE + '/decks/' + deck.id, { headers });
    const data = await own.json();
    assert.strictEqual(data.cards.length, 2);
    assert.strictEqual(data.cards[0].question, 'First question?');
});


test('AT-22: bad emails are refused and a normal email works', async () => {
    const password = process.env.QA_PASSWORD;
    assert.ok(password, 'Set QA_PASSWORD in the Terminal first.');

    const badEmails = [
        'no-at-sign.example.test',
        'no-ending@example',
        'has space@example.test',
        '@example.test',
        'short-ending@example.t',
        '',
        'a'.repeat(250) + '@example.test',
    ];

    for (const email of badEmails) {
        const res = await fetch(BASE + '/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });
        assert.strictEqual(res.status, 400, 'should be refused: ' + email.slice(0, 40));
        assert.strictEqual((await res.json()).error, 'Please enter a valid email.');
    }

    // A normal email works.
    const user = await signUpFake('normal');
    assert.ok(user.email.endsWith('@example.test'));
});

test('AT-23: weak passwords are refused with the password rule message', async () => {
    const lengthMessage = 'Password must be at least 8 characters.';
    const partsMessage = 'Password needs a capital letter, a lowercase letter, a number and a symbol.';

    const cases = [
        ['', lengthMessage],
        ['Short1!', lengthMessage],
        ['nocapital1!', partsMessage],
        ['NOLOWERCASE1!', partsMessage],
        ['NoNumberHere!', partsMessage],
        ['NoSymbol123', partsMessage],
    ];

    for (let i = 0; i < cases.length; i++) {
        const [password, message] = cases[i];
        const res = await fetch(BASE + '/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'qa-' + Date.now() + '-weak' + i + '@example.test',
                password,
            }),
        });
        assert.strictEqual(res.status, 400, 'should be refused: case ' + i);
        assert.strictEqual((await res.json()).error, message);
    }
});