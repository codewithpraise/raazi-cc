const fs = require('fs');
const path = require('path');
const env = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
const match = env.match(/DATABASE_URI=(.*)/);
const dbUrl = match[1].trim().replace(/^['"]|['"]$/g, '');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: dbUrl });

async function check() {
  try {
    const docs = await pool.query("SELECT id, slug, image_url, card_image_url FROM doctors WHERE slug LIKE '%qurat%'");
    console.log('Postgres doctors:', docs.rows);

    const kv = await pool.query("SELECT key, data FROM payload_kv WHERE key = 'website_content_studio_data'");
    if (kv.rows.length > 0) {
      const data = kv.rows[0].data;
      const qDocs = data?.doctorsList?.filter(d => (d.name && d.name.toLowerCase().includes('qurat')) || (d.slug && d.slug.includes('qurat')));
      console.log('KV studio qurat docs in doctorsList:', qDocs);
      console.log('KV customDoctorImages:', data?.customDoctorImages);
    } else {
      console.log('No website_content_studio_data in payload_kv');
    }
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

check();

