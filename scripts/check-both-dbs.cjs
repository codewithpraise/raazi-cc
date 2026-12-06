const { Pool } = require('pg');

const prodDbUrl = (process.env.DATABASE_URI || '');
const stagingDbUrl = (process.env.DATABASE_URI || '');

async function check() {
  console.log('--- CHECKING NEONDB (PROD) ---');
  const poolProd = new Pool({ connectionString: prodDbUrl });
  try {
    const docs = await poolProd.query("SELECT id, slug, image_url, card_image_url FROM doctors WHERE slug LIKE '%qurat%'");
    console.log('neondb doctors:', docs.rows);
  } catch (e) {
    console.error('neondb error:', e.message);
  } finally {
    await poolProd.end();
  }

  console.log('--- CHECKING RAAZI_STAGING ---');
  const poolStaging = new Pool({ connectionString: stagingDbUrl });
  try {
    const docs = await poolStaging.query("SELECT id, slug, image_url, card_image_url FROM doctors WHERE slug LIKE '%qurat%'");
    console.log('raazi_staging doctors:', docs.rows);
  } catch (e) {
    console.error('raazi_staging error:', e.message);
  } finally {
    await poolStaging.end();
  }
}

check();

