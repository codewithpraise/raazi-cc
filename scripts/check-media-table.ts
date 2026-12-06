try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import pg from 'pg';
const { Pool } = pg;

async function check() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false }
  });
  const res = await pool.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'media'
    ORDER BY ordinal_position;
  `);
  console.log('Columns in "media" table:', res.rows.map(r => `${r.column_name} (${r.data_type})`));
  
  try {
    const data = await pool.query(`SELECT count(*) FROM media;`);
    console.log('Media count:', data.rows[0].count);
  } catch (e: any) {
    console.error('Error querying media:', e.message);
  }
  await pool.end();
}
check().catch(console.error);
