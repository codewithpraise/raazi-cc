const { Pool } = require('pg');

const stagingDbUrl = (process.env.DATABASE_URI || '');

async function checkKV() {
  const pool = new Pool({ connectionString: stagingDbUrl });
  const res = await pool.query("SELECT data FROM payload_kv WHERE key = 'website_content_studio_data'");
  const doc = res.rows[0].data.doctorsList.find(d => d.slug === 'sadia-ahmed');
  console.log('staging KV doctor for sadia-ahmed:', doc ? {
    slug: doc.slug,
    imageUrl: doc.imageUrl,
    portraitUrl: doc.portraitUrl,
    photo: doc.photo,
    hasImage: doc.hasImage
  } : 'Not found');
  await pool.end();
}

checkKV();

