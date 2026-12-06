const fs = require('fs');
const path = require('path');
const env = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
const match = env.match(/DATABASE_URI=(.*)/);
const dbUrl = match[1].trim().replace(/^['"]|['"]$/g, '');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: dbUrl });

async function check() {
  try {
    const res = await pool.query("SELECT id, slug, image_url, card_image_url FROM doctors WHERE slug LIKE '%qurat%'");
    console.log('--- DOCTORS TABLE ---');
    console.log(res.rows);

    const cols = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'payload_kv'");
    console.log('payload_kv columns:', cols.rows.map(r => r.column_name));

    const kv = await pool.query("SELECT * FROM payload_kv LIMIT 5");
    console.log('payload_kv sample keys:', kv.rows.map(r => r.key || r.id));
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

check();
