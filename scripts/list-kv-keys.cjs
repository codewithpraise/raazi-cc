const fs = require('fs');
const path = require('path');
const env = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
const match = env.match(/DATABASE_URI=(.*)/);
const dbUrl = match[1].trim().replace(/^['"]|['"]$/g, '');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: dbUrl });

async function run() {
  const res = await pool.query('SELECT key FROM payload_kv');
  console.log('Keys in payload_kv:', res.rows.map(r => r.key));
  for (const row of res.rows) {
    const val = await pool.query('SELECT key, data FROM payload_kv WHERE key = $1', [row.key]);
    const str = JSON.stringify(val.rows[0].data);
    if (str.includes('qurat') || str.includes('dr-qurat')) {
      console.log('Found qurat in key:', row.key);
    }
  }
  await pool.end();
}

run().catch(console.error);

