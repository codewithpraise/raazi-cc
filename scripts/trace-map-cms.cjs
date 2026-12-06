const { DOCTORS_DATA } = require('../src/lib/data/doctors.ts');

// Replicate mapCmsDoctorToDoctor logic:
const staticDoc = DOCTORS_DATA.find(d => d.slug === 'sadia-ahmed');
console.log('staticDoc sadia-ahmed:', {
  slug: staticDoc?.slug,
  imageUrl: staticDoc?.imageUrl,
  portraitUrl: staticDoc?.portraitUrl,
  hasImage: staticDoc?.hasImage
});

// Now let's see what Payload CMS collection 'doctors' fields are:
// In Payload, what is the field name for image?
// In Payload collection Doctors.ts:
// Is it 'imageUrl' or 'photo' or 'image_url'?
const { Pool } = require('pg');
const fs = require('fs');
const envFile = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
const dbUrl = envFile.match(/DATABASE_URI=(.*)/)[1].trim().replace(/^["']|["']$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function run() {
  const res = await pool.query("SELECT * FROM doctors WHERE slug = 'sadia-ahmed'");
  const row = res.rows[0];
  console.log('Database row keys:', Object.keys(row));
  console.log('Database row image_url:', row.image_url);
  console.log('Database row photo_id:', row.photo_id);

  // In Payload, when payload.find({ collection: 'doctors' }) is called:
  // How does Payload map database columns to document fields in JavaScript?
  // In Payload:
  // does payload.find return `imageUrl` or `image_url`?
  // Let's check Payload schema or test with payload!
  await pool.end();
}
run().catch(console.error);

