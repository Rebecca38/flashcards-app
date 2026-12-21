const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { parseCards } = require('./parseCards');

function readSample(fileName) {
  return fs.readFileSync(path.join(__dirname, 'test-data', fileName), 'utf8');
}

test('AT-01: a good reply gives three clean cards in order', () => {
  const cards = parseCards(readSample('good-reply.txt'));

  assert.deepStrictEqual(cards, [
    { question: 'What does GET do?', answer: 'GET reads data.' },
    { question: 'What does POST do?', answer: 'POST creates data.' },
    { question: 'What does 404 mean?', answer: '404 means not found.' },
  ]);
});

test('a reply with extra text around the cards still works', () => {
  const cards = parseCards(readSample('junk-around-reply.txt'));

  assert.strictEqual(cards.length, 2);
  assert.strictEqual(cards[1].question, 'What does DELETE do?');
});

test('AT-04: a reply with a card missing its answer is rejected', () => {
  assert.throws(
    () => parseCards(readSample('missing-field-reply.txt')),
    /missing its question or answer/
  );
});

test('AT-04: a reply with an empty answer and a spaces-only answer is rejected', () => {
  assert.throws(
    () => parseCards(readSample('empty-side-reply.txt')),
    /missing its question or answer/
  );
});

test('AT-03: a reply with broken JSON is rejected', () => {
  assert.throws(
    () => parseCards(readSample('invalid-json-reply.txt')),
    /not valid JSON/
  );
});

test('AT-03: a reply that stops in the middle of a card is rejected', () => {
  const cutOff = '[ { "question": "What does GET do?", "answer": "GET reads data." }, { "question": "What does POST';
  assert.throws(() => parseCards(cutOff), /did not contain a list of cards/);
});

test('AT-02: an empty reply is rejected', () => {
  assert.throws(
    () => parseCards(readSample('empty-reply.txt')),
    /was empty/
  );
});

test('AT-02: a reply with only spaces and blank lines is rejected', () => {
  assert.throws(() => parseCards('   \n  \n   '), /was empty/);
});