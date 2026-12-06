const fs = require('fs');
const path = require('path');
const env = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
const match = env.match(/DATABASE_URI=(.*)/);
const dbUrl = match[1].trim().replace(/^['"]|['"]$/g, '');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: dbUrl });

async function main() {
  try {
    const keys = await pool.query('SELECT key FROM payload_kv');
    console.log('payload_kv keys:', keys.rows);

    const kv = await pool.query("SELECT key, length(data::text) as len FROM payload_kv WHERE key = 'website_content_studio_data'");
    console.log('website_content_studio_data:', kv.rows);

    if (kv.rows.length > 0) {
      const dataRes = await pool.query("SELECT data FROM payload_kv WHERE key = 'website_content_studio_data'");
      const studio = dataRes.rows[0].data;
      console.log('studio keys:', Object.keys(studio));
      const docs = studio.doctorsList || [];
      console.log('Total doctors in studio:', docs.length);
      const q = docs.filter(d => (d.name && d.name.toLowerCase().includes('qurat')) || (d.slug && d.slug.includes('qurat')));
      console.log('Qurat in studio data:', JSON.stringify(q, null, 2));
    }
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

main();

