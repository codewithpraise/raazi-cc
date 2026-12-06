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
      SELECT id, slug, image_url, card_image_url, updated_at 
      FROM doctors 
      WHERE image_url IS NOT NULL OR card_image_url IS NOT NULL;
    `);
    console.log('Doctors with non-null image_url in DB:', res.rows.length, res.rows);

    const recent = await pool.query(`
      SELECT id, slug, updated_at 
      FROM doctors 
      ORDER BY updated_at DESC LIMIT 5;
    `);
    console.log('Most recently updated doctors in DB:', recent.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

main();
