const fs = require('fs');
const path = require('path');
const env = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
const match = env.match(/DATABASE_URI=(.*)/);
const dbUrl = match[1].trim().replace(/^['"]|['"]$/g, '');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: dbUrl });

async function main() {
  try {
    const res = await pool.query('SELECT id, slug, title FROM pages LIMIT 25;');
    console.log('Pages count:', res.rowCount);
    console.log('Pages:', res.rows);

    const kvRes = await pool.query("SELECT key FROM payload_kv;");
    console.log('KV keys:', kvRes.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

main();
