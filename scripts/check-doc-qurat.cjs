const fs = require('fs');
const path = require('path');
const env = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
const match = env.match(/DATABASE_URI=(.*)/);
const dbUrl = match[1].trim().replace(/^['"]|['"]$/g, '');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: dbUrl });

async function check() {
  const res = await pool.query("SELECT id, slug, full_name_en, image_url, card_image_url, department_id, subspecialty_en FROM doctors WHERE full_name_en ILIKE '%Qurat%' OR slug ILIKE '%qurat%'");
  console.log('DOCTORS IN DB:', JSON.stringify(res.rows, null, 2));

  try {
    const cmsRes = await pool.query("SELECT section_id, updated_at FROM website_content_staging");
    console.log('CMS STAGING SECTIONS IN DB:', cmsRes.rows);
  } catch (e) {
    console.log('Error querying website_content_staging:', e.message);
  }

  await pool.end();
}

check().catch(console.error);
