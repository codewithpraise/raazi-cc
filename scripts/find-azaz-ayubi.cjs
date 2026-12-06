const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const client = new Client({
  connectionString: (process.env.DATABASE_URI || '')
});

async function run() {
  await client.connect();

  const res = await client.query(`
    SELECT d.id, d.slug, d.is_active, d._status, dl.name 
    FROM doctors d 
    LEFT JOIN doctors_locales dl ON dl._parent_id = d.id 
    WHERE d.slug LIKE '%azaz%' OR d.slug LIKE '%ayubi%' OR dl.name ILIKE '%azaz%' OR dl.name ILIKE '%ayubi%';
  `);
  console.log('Results in Neon DB:\n', res.rows);

  const maxId = await client.query("SELECT MAX(id) FROM doctors");
  console.log('Max doctor ID in Neon DB:', maxId.rows[0].max);

  // Check baseline files
  const adminFile = path.join(__dirname, '..', 'public', 'api', 'data', 'admin_doctors_baseline.json');
  if (fs.existsSync(adminFile)) {
    const adminData = JSON.parse(fs.readFileSync(adminFile, 'utf-8'));
    const match = (adminData.doctors || []).filter(d => 
      (d.slug && (d.slug.includes('azaz') || d.slug.includes('ayubi'))) ||
      (d.name && (d.name.toLowerCase().includes('azaz') || d.name.toLowerCase().includes('ayubi')))
    );
    console.log('Matches in admin_doctors_baseline.json:\n', match);
  }

  // Check src/lib/data/doctors.ts
  const doctorsTs = fs.readFileSync(path.join(__dirname, '..', 'src', 'lib', 'data', 'doctors.ts'), 'utf-8');
  console.log('doctors.ts contains ayubi:', doctorsTs.includes('ayubi') || doctorsTs.includes('Ayubi') || doctorsTs.includes('azaz') || doctorsTs.includes('Azaz'));

  await client.end();
}

run().catch(console.error);
