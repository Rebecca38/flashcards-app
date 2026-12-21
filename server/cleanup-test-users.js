// Deletes fake test users (qa-...@example.test) from the TEST copy of the database.
// Their decks and cards are deleted with them.
// It reads only .env.test, so it can never touch the real database.
require('dotenv').config({ path: '.env.test', override: true, quiet: true });
const { Client } = require('pg');

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log('No DATABASE_URL in .env.test. Nothing was deleted.');
    process.exit(1);
  }
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  const result = await client.query(
    'DELETE FROM users WHERE email LIKE $1 RETURNING email',
    ['qa-%@example.test']
  );
  console.log('Deleted ' + result.rowCount + ' test user(s).');
  result.rows.forEach((row) => console.log(' - ' + row.email));
  await client.end();
}

main().catch((err) => {
  console.error('Cleanup failed:', err.message);
  process.exit(1);
});