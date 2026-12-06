const fs = require('fs');
const path = require('path');
const env = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
const match = env.match(/DATABASE_URI=(.*)/);
const dbUrl = match[1].trim().replace(/^['"]|['"]$/g, '');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: dbUrl });

async function main() {
  try {
    const cols = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'doctors'
    `);
    console.log('Columns in doctors:', cols.rows.map(r => r.column_name).join(', '));

    const res = await pool.query(`SELECT * FROM doctors WHERE slug ILIKE '%qurat%'`);
    console.log('\n--- DOCTORS TABLE ---', res.rows);

    const kv = await pool.query(`SELECT data FROM payload_kv WHERE key = 'website_content_studio_data'`);
    console.log('\n--- PAYLOAD_KV STUDIO DATA ---');
    if (kv.rows.length > 0) {
      const studio = kv.rows[0].data;
      const docs = studio?.doctorsList || [];
      const qDocs = docs.filter(d => (d.name && d.name.toLowerCase().includes('qurat')) || (d.slug && d.slug.includes('qurat')));
      qDocs.forEach(d => {
        console.log('Studio Doctor:', {
          id: d.id,
          name: d.name,
          slug: d.slug,
          gender: d.gender,
          departmentSlug: d.departmentSlug,
          imageUrl: d.imageUrl,
          portraitUrl: d.portraitUrl
        });
      });
    }
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await pool.end();
  }
}

main();
