const { Pool } = require('pg');
const fs = require('fs');

let dbUrl = process.env.DATABASE_URI || process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!dbUrl && fs.existsSync('d:/raazi/raazi-platform/.env.local')) {
  const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
  const m = envFile.match(/DATABASE_URI=(.*)/) || envFile.match(/POSTGRES_URL=(.*)/);
  if (m) dbUrl = m[1].trim().replace(/^["']|["']$/g, '');
}

if (!dbUrl) {
  console.log('No DB connection string');
  process.exit(0);
}

const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function checkAndSync() {
  const slugs = ['sadia-ahmed', 'shazia-tabassum', 'afia-ayub', 'waseem-sajjad'];
  
  await pool.query(
    "UPDATE doctors SET image_url = '/media/doctors/portraits/dr-sadia-ahmed.webp', card_image_url = '/media/doctors/cards/dr-sadia-ahmed-card.jpg' WHERE slug = 'sadia-ahmed'"
  );
  await pool.query(
    "UPDATE doctors SET image_url = '/media/doctors/portraits/dr-shazia-tabassum.webp', card_image_url = '/media/doctors/cards/dr-shazia-tabassum-card.jpg' WHERE slug = 'shazia-tabassum'"
  );
  await pool.query(
    "UPDATE doctors SET image_url = '/media/doctors/portraits/dr-afia-ayub.webp', card_image_url = '/media/doctors/cards/dr-afia-ayub-card.jpg' WHERE slug = 'afia-ayub'"
  );
  await pool.query(
    "UPDATE doctors SET image_url = '/media/doctors/portraits/dr-waseem-sajjad.webp', card_image_url = '/media/doctors/cards/dr-waseem-sajjad-card.jpg' WHERE slug = 'waseem-sajjad'"
  );

  const after = await pool.query(
    "SELECT slug, title, image_url, card_image_url FROM doctors WHERE slug = ANY($1)",
    [slugs]
  );
  console.log('Postgres records after sync:', after.rows);

  // Now check payload_kv website_content_studio_data
  const kvRes = await pool.query("SELECT key, data FROM payload_kv WHERE key = 'website_content_studio_data'");
  if (kvRes.rows.length > 0) {
    let val = kvRes.rows[0].data;
    if (typeof val === 'string') {
      try { val = JSON.parse(val); } catch(e) {}
    }
    if (val && Array.isArray(val.doctorsList)) {
      let updatedCount = 0;
      for (const d of val.doctorsList) {
        if (d.slug === 'sadia-ahmed') {
          d.imageUrl = '/media/doctors/portraits/dr-sadia-ahmed.webp';
          d.portraitUrl = '/media/doctors/portraits/dr-sadia-ahmed.webp';
          d.photo = '/media/doctors/portraits/dr-sadia-ahmed.webp';
          d.cardImageUrl = '/media/doctors/cards/dr-sadia-ahmed-card.jpg';
          updatedCount++;
        }
        if (d.slug === 'shazia-tabassum') {
          d.imageUrl = '/media/doctors/portraits/dr-shazia-tabassum.webp';
          d.portraitUrl = '/media/doctors/portraits/dr-shazia-tabassum.webp';
          d.photo = '/media/doctors/portraits/dr-shazia-tabassum.webp';
          d.cardImageUrl = '/media/doctors/cards/dr-shazia-tabassum-card.jpg';
          updatedCount++;
        }
        if (d.slug === 'afia-ayub') {
          d.imageUrl = '/media/doctors/portraits/dr-afia-ayub.webp';
          d.portraitUrl = '/media/doctors/portraits/dr-afia-ayub.webp';
          d.photo = '/media/doctors/portraits/dr-afia-ayub.webp';
          d.cardImageUrl = '/media/doctors/cards/dr-afia-ayub-card.jpg';
          updatedCount++;
        }
        if (d.slug === 'waseem-sajjad') {
          d.imageUrl = '/media/doctors/portraits/dr-waseem-sajjad.webp';
          d.portraitUrl = '/media/doctors/portraits/dr-waseem-sajjad.webp';
          d.photo = '/media/doctors/portraits/dr-waseem-sajjad.webp';
          d.cardImageUrl = '/media/doctors/cards/dr-waseem-sajjad-card.jpg';
          updatedCount++;
        }
      }
      console.log(`Updated ${updatedCount} doctors in payload_kv doctorsList`);
      await pool.query(
        "UPDATE payload_kv SET data = $1 WHERE key = 'website_content_studio_data'",
        [typeof kvRes.rows[0].data === 'string' ? JSON.stringify(val) : val]
      );
      console.log('payload_kv updated successfully!');
    }
  }

  await pool.end();
}

checkAndSync().catch(e => {
  console.error(e);
  process.exit(1);
});
