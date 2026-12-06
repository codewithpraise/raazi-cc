const { Pool } = require('pg');

const prodDbUrl = (process.env.DATABASE_URI || '');
const stagingDbUrl = (process.env.DATABASE_URI || '');

async function syncDb(dbUrl, name) {
  console.log(`\n=== SYNCING ${name} ===`);
  const pool = new Pool({ connectionString: dbUrl });

  // 1. Update doctors table for all 4 doctors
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

  console.log(`Updated 4 doctors in doctors table of ${name}`);

  // 2. Check and update payload_kv website_content_studio_data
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
          d.hasImage = true;
          updatedCount++;
        }
        if (d.slug === 'shazia-tabassum') {
          d.imageUrl = '/media/doctors/portraits/dr-shazia-tabassum.webp';
          d.portraitUrl = '/media/doctors/portraits/dr-shazia-tabassum.webp';
          d.photo = '/media/doctors/portraits/dr-shazia-tabassum.webp';
          d.cardImageUrl = '/media/doctors/cards/dr-shazia-tabassum-card.jpg';
          d.hasImage = true;
          updatedCount++;
        }
        if (d.slug === 'afia-ayub') {
          d.imageUrl = '/media/doctors/portraits/dr-afia-ayub.webp';
          d.portraitUrl = '/media/doctors/portraits/dr-afia-ayub.webp';
          d.photo = '/media/doctors/portraits/dr-afia-ayub.webp';
          d.cardImageUrl = '/media/doctors/cards/dr-afia-ayub-card.jpg';
          d.hasImage = true;
          updatedCount++;
        }
        if (d.slug === 'waseem-sajjad') {
          d.imageUrl = '/media/doctors/portraits/dr-waseem-sajjad.webp';
          d.portraitUrl = '/media/doctors/portraits/dr-waseem-sajjad.webp';
          d.photo = '/media/doctors/portraits/dr-waseem-sajjad.webp';
          d.cardImageUrl = '/media/doctors/cards/dr-waseem-sajjad-card.jpg';
          d.hasImage = true;
          updatedCount++;
        }
      }
      console.log(`Updated ${updatedCount} doctors in payload_kv doctorsList of ${name}`);
      await pool.query(
        "UPDATE payload_kv SET data = $1 WHERE key = 'website_content_studio_data'",
        [typeof kvRes.rows[0].data === 'string' ? JSON.stringify(val) : val]
      );
      console.log(`payload_kv updated successfully in ${name}!`);
    }
  }

  await pool.end();
}

async function main() {
  await syncDb(prodDbUrl, 'PROD (neondb)');
  await syncDb(stagingDbUrl, 'STAGING (raazi_staging)');
  console.log('\nAll databases synced successfully!');
}

main().catch(console.error);

