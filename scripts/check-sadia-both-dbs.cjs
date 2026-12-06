const { Pool } = require('pg');

const prodDbUrl = (process.env.DATABASE_URI || '');
const stagingDbUrl = (process.env.DATABASE_URI || '');

async function check() {
  console.log('=== NEONDB (PROD) ===');
  const poolProd = new Pool({ connectionString: prodDbUrl });
  try {
    const docs = await poolProd.query("SELECT id, slug, image_url, card_image_url FROM doctors WHERE slug = 'sadia-ahmed'");
    console.log('neondb sadia-ahmed:', docs.rows[0]);
    const kv = await poolProd.query("SELECT key FROM payload_kv");
    console.log('neondb payload_kv keys:', kv.rows);
  } catch (e) {
    console.error('neondb error:', e.message);
  } finally {
    await poolProd.end();
  }

  console.log('=== RAAZI_STAGING ===');
  const poolStaging = new Pool({ connectionString: stagingDbUrl });
  try {
    const docs = await poolStaging.query("SELECT id, slug, image_url, card_image_url FROM doctors WHERE slug = 'sadia-ahmed'");
    console.log('staging sadia-ahmed:', docs.rows[0]);
    const kv = await poolStaging.query("SELECT key FROM payload_kv");
    console.log('staging payload_kv keys:', kv.rows);
  } catch (e) {
    console.error('staging error:', e.message);
  } finally {
    await poolStaging.end();
  }
}

check();

