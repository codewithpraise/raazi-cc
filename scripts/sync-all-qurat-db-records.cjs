const { Pool } = require('pg');

const stagingDbUrl = (process.env.DATABASE_URI || '');
const prodDbUrl = (process.env.DATABASE_URI || '');

const quratRadioImg = 'https://pub-f92d69e5b7ba4c45b2d457879d95da3d.r2.dev/media/uploads/dr-qurat-ul-ain-radiologist-1793891508070.webp';
const quratRadioCard = '/media/doctors/cards/dr-qurat-ul-ain-radio-card.jpg';

const quratPeadsImg = '/media/doctors/portraits/dr-qurat-ul-ain-pead.webp';
const quratPeadsCard = '/media/doctors/cards/dr-qurat-ul-ain-card.jpg';

async function syncDb(name, dbUrl) {
  console.log(`\n=== Synchronizing ${name} ===`);
  const pool = new Pool({ connectionString: dbUrl });

  try {
    // 1. Update doctors table
    await pool.query(
      `UPDATE doctors 
       SET image_url = $1, card_image_url = $2
       WHERE slug = 'qurat-ul-ain-radiology' OR id = 141;`,
      [quratRadioImg, quratRadioCard]
    );
    console.log(`[${name}] Updated qurat-ul-ain-radiology in doctors table.`);

    await pool.query(
      `UPDATE doctors 
       SET image_url = $1, card_image_url = $2
       WHERE slug = 'qurat-ul-ain-peads' OR id = 121;`,
      [quratPeadsImg, quratPeadsCard]
    );
    console.log(`[${name}] Updated qurat-ul-ain-peads in doctors table.`);

    // 2. Update website_content_studio_data in payload_kv if present
    const kvRes = await pool.query("SELECT data FROM payload_kv WHERE key = 'website_content_studio_data'");
    if (kvRes.rows.length > 0) {
      const data = kvRes.rows[0].data;
      if (Array.isArray(data.doctorsList)) {
        data.doctorsList = data.doctorsList.map(d => {
          if (d.slug === 'qurat-ul-ain-radiology' || d.id === 'doc-qurat-ul-ain-radiology' || d.id === '141' || d.id === 141) {
            return {
              ...d,
              gender: 'female',
              imageUrl: quratRadioImg,
              photo: quratRadioImg,
              portraitUrl: quratRadioImg,
              hasImage: true,
              cardImageUrl: quratRadioCard,
            };
          }
          if (d.slug === 'qurat-ul-ain-peads' || d.id === 'doc-qurat-ul-ain-peads' || d.id === '121' || d.id === 121) {
            return {
              ...d,
              gender: 'female',
              imageUrl: quratPeadsImg,
              photo: quratPeadsImg,
              portraitUrl: quratPeadsImg,
              hasImage: true,
              cardImageUrl: quratPeadsCard,
            };
          }
          return d;
        });

        await pool.query(
          "UPDATE payload_kv SET data = $1::jsonb WHERE key = 'website_content_studio_data'",
          [JSON.stringify(data)]
        );
        console.log(`[${name}] Synchronized qurat doctors in payload_kv.`);
      }
    } else {
      console.log(`[${name}] No payload_kv row found.`);
    }

    // Verify
    const check = await pool.query("SELECT id, slug, image_url, card_image_url FROM doctors WHERE slug LIKE '%qurat%'");
    console.log(`[${name}] Final doctors table state:`, check.rows);

  } catch (err) {
    console.error(`[${name}] Error:`, err.message);
  } finally {
    await pool.end();
  }
}

async function main() {
  await syncDb('RAAZI_STAGING', stagingDbUrl);
  await syncDb('NEONDB_PROD', prodDbUrl);
  console.log('\nAll databases synchronized successfully!');
}

main().catch(console.error);
