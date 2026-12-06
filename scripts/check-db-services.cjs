const { Pool } = require('pg');
const fs = require('fs');

const envContent = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
let dbUri = '';
for (const line of envContent.split('\n')) {
  if (line.startsWith('DATABASE_URI=')) {
    dbUri = line.replace('DATABASE_URI=', '').trim().replace(/^["']|["']$/g, '');
  }
}

async function listAllSlugs() {
  const pool = new Pool({ connectionString: dbUri });
  try {
    const s = await pool.query('SELECT slug FROM services');
    console.log('Services (' + s.rows.length + '):', s.rows.map(r => r.slug));

    const d = await pool.query('SELECT slug FROM departments');
    console.log('Departments (' + d.rows.length + '):', d.rows.map(r => r.slug));

    const n = await pool.query('SELECT slug FROM news_articles');
    console.log('News Articles (' + n.rows.length + '):', n.rows.map(r => r.slug));

    const c = await pool.query('SELECT slug FROM careers');
    console.log('Careers (' + c.rows.length + '):', c.rows.map(r => r.slug));

    const f = await pool.query('SELECT slug FROM facilities');
    console.log('Facilities (' + f.rows.length + '):', f.rows.map(r => r.slug));
  } catch (err) {
    console.log('DB error:', err.message);
  } finally {
    await pool.end();
  }
}
listAllSlugs();
