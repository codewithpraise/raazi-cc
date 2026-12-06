const { Pool } = require('pg');
const fs = require('fs');
const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function check() {
  const res = await pool.query("SELECT id, slug, title, image_url, card_image_url FROM doctors WHERE slug = 'sadia-ahmed'");
  console.log('Postgres row for sadia-ahmed:', res.rows[0]);
  
  const kvRes = await pool.query("SELECT key, data FROM payload_kv WHERE key = 'website_content_studio_data'");
  console.log('KV row exists:', kvRes.rows.length > 0);
  if (kvRes.rows.length > 0) {
    const data = kvRes.rows[0].data;
    if (data && Array.isArray(data.doctorsList)) {
      const doc = data.doctorsList.find(d => d.slug === 'sadia-ahmed');
      console.log('KV doctor for sadia-ahmed:', doc ? {
        slug: doc.slug,
        imageUrl: doc.imageUrl,
        portraitUrl: doc.portraitUrl,
        photo: doc.photo,
        hasImage: doc.hasImage
      } : 'Not found in KV');
    }
  }

  await pool.end();
}

check().catch(console.error);

