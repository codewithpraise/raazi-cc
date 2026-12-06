const { Pool } = require('pg');
const stagingDbUrl = (process.env.DATABASE_URI || '');

async function check() {
  const pool = new Pool({ connectionString: stagingDbUrl });
  const res = await pool.query("SELECT data FROM payload_kv WHERE key = 'website_content_studio_data'");
  const data = res.rows[0].data;
  console.log('Keys in data:', Object.keys(data));
  const docs = data.doctorsList;
  console.log('doctorsList count:', docs ? docs.length : 0);
  if (docs) {
    const qDocs = docs.filter(d => (d.name && d.name.toLowerCase().includes('qurat')) || (d.slug && d.slug.includes('qurat')));
    console.log('qDocs in studio doctorsList:', qDocs);
  }
  await pool.end();
}

check().catch(console.error);

