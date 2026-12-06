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
      SELECT p.id, p.slug, p.is_active, l.title, l.excerpt 
      FROM pages p
      LEFT JOIN pages_locales l ON l._parent_id = p.id AND l._locale = 'en';
    `);
    console.log('Pages in database:', res.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

main();

