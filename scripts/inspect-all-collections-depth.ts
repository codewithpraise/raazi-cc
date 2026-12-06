try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import pg from 'pg';
const { Pool } = pg;

async function check() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false }
  });

  const tables = [
    'pages', 'news_articles', 'faqs', 'notices', 'legal_documents',
    'donation_campaigns', 'careers', 'contact_points', 'search_aliases',
    'facilities', 'buildings', 'floors', 'rooms', 'departments',
    'specialties', 'doctors', 'services', 'homepage', 'site_settings',
    'navigation', 'emergency_banner'
  ];

  console.log('=== ROW COUNTS & STATUS AUDIT ===');
  for (const t of tables) {
    try {
      const countRes = await pool.query(`SELECT count(*) FROM "${t}";`);
      let statusInfo = '';
      try {
        const statusRes = await pool.query(`SELECT _status, count(*) FROM "${t}" GROUP BY _status;`);
        statusInfo = statusRes.rows.map(r => `${r._status || 'none'}: ${r.count}`).join(', ');
      } catch {
        statusInfo = 'no _status column';
      }
      console.log(`${t.padEnd(20)}: ${countRes.rows[0].count} rows (${statusInfo})`);
    } catch (e: any) {
      console.log(`${t.padEnd(20)}: ERROR: ${e.message}`);
    }
  }

  console.log('\n=== PAGES TABLE DETAIL ===');
  try {
    const pages = await pool.query(`SELECT id, slug, _status FROM pages;`);
    console.log('Pages:', pages.rows);
  } catch (e: any) {
    console.error('Error querying pages:', e.message);
  }

  await pool.end();
}
check().catch(console.error);
