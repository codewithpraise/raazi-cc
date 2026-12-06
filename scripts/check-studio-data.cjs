const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function check() {
  const res = await pool.query(`SELECT key, data FROM payload_kv WHERE key = 'website_content_studio_data'`);
  console.log('Row count:', res.rows.length);
  if (res.rows.length > 0) {
    console.log(JSON.stringify(res.rows[0].data, null, 2));
  }
  await pool.end();
}
check();

