import pg from 'pg';
const { Pool } = pg;

const neondb = (process.env.DATABASE_URI || '');
const pool = new Pool({ connectionString: neondb, ssl: { rejectUnauthorized: false } });

const vRes = await pool.query("SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = '_facilities_v_version_images'");
console.log('_facilities_v_version_images columns:', vRes.rows);

await pool.end();
