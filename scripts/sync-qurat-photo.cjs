const fs = require('fs');
const path = require('path');
const env = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
const match = env.match(/DATABASE_URI=(.*)/);
const dbUrl = match[1].trim().replace(/^['"]|['"]$/g, '');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: dbUrl });

async function syncQurat() {
  const imageUrl = 'https://pub-f92d69e5b7ba4c45b2d457879d95da3d.r2.dev/media/uploads/dr-qurat-ul-ain-radiologist-1793891508070.webp';
  const cardUrl = '/media/doctors/cards/dr-qurat-ul-ain-radio-card.jpg';

  const res = await pool.query(
    `UPDATE doctors 
     SET image_url = $1, card_image_url = $2, updated_at = NOW() 
     WHERE id = 141 OR slug = 'qurat-ul-ain-radiology' 
     RETURNING id, slug, image_url, card_image_url;`,
    [imageUrl, cardUrl]
  );
  console.log('Updated doctor in DB:', res.rows);

  // Also check if there is website_content_staging or payload_kv
  try {
    const kv = await pool.query(`SELECT data FROM payload_kv WHERE key = 'website_content_studio_data';`);
    if (kv.rows.length > 0 && kv.rows[0].data) {
      const data = kv.rows[0].data;
      if (Array.isArray(data.doctorsList)) {
        data.doctorsList = data.doctorsList.map(d => {
          if (d.slug === 'qurat-ul-ain-radiology' || d.id === 'doc-qurat-ul-ain-radiology' || d.id === 141) {
            return { ...d, imageUrl, portraitUrl: imageUrl, cardImageUrl: cardUrl };
          }
          return d;
        });
        await pool.query(
          `UPDATE payload_kv SET data = $1, updated_at = NOW() WHERE key = 'website_content_studio_data';`,
          [JSON.stringify(data)]
        );
        console.log('Updated Qurat Ul Ain in payload_kv website_content_studio_data');
      }
    }
  } catch (e) {
    console.warn('KV update note:', e.message);
  }

  await pool.end();
}

syncQurat().catch(console.error);

