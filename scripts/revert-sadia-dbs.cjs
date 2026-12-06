const { Pool } = require('pg');

const prodDbUrl = (process.env.DATABASE_URI || '');
const stagingDbUrl = (process.env.DATABASE_URI || '');

async function revertDb(dbUrl, name) {
  console.log(`\n=== REVERTING SADIA AHMED IN ${name} ===`);
  const pool = new Pool({ connectionString: dbUrl });

  // 1. Set image_url = null, card_image_url = null in doctors table
  await pool.query(
    "UPDATE doctors SET image_url = NULL, card_image_url = NULL WHERE slug = 'sadia-ahmed'"
  );
  console.log(`Reverted sadia-ahmed in doctors table of ${name}`);

  // 2. Check and revert in payload_kv website_content_studio_data
  const kvRes = await pool.query("SELECT key, data FROM payload_kv WHERE key = 'website_content_studio_data'");
  if (kvRes.rows.length > 0) {
    let val = kvRes.rows[0].data;
    if (typeof val === 'string') {
      try { val = JSON.parse(val); } catch(e) {}
    }
    if (val && Array.isArray(val.doctorsList)) {
      let updated = false;
      for (const d of val.doctorsList) {
        if (d.slug === 'sadia-ahmed') {
          d.imageUrl = null;
          d.portraitUrl = null;
          d.photo = null;
          d.cardImageUrl = null;
          d.hasImage = false;
          updated = true;
        }
      }
      if (updated) {
        console.log(`Reverted sadia-ahmed in payload_kv of ${name}`);
        await pool.query(
          "UPDATE payload_kv SET data = $1 WHERE key = 'website_content_studio_data'",
          [typeof kvRes.rows[0].data === 'string' ? JSON.stringify(val) : val]
        );
        console.log(`payload_kv updated successfully in ${name}!`);
      }
    }
  }

  await pool.end();
}

async function main() {
  await revertDb(prodDbUrl, 'PROD (neondb)');
  await revertDb(stagingDbUrl, 'STAGING (raazi_staging)');
  console.log('\nAll databases updated: Dr Sadia Ahmed has no image and no card.');
}

main().catch(console.error);

