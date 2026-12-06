const fs = require('fs');
const path = require('path');
const env = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
const match = env.match(/DATABASE_URI=(.*)/);
const dbUrl = match[1].trim().replace(/^['"]|['"]$/g, '');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: dbUrl });

async function main() {
  try {
    const res = await pool.query(`
      UPDATE doctors 
      SET image_url = NULL, card_image_url = NULL, updated_at = NOW() 
      WHERE slug IN ('qurat-ul-ain-radiology', 'qurat-ul-ain-peads') 
      RETURNING id, slug, image_url, card_image_url;
    `);
    console.log('Cleared doctors in DB:', res.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

main();
