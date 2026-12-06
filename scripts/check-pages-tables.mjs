import pg from 'pg';
const { Pool } = pg;

const neondb = (process.env.DATABASE_URI || '');
const pool = new Pool({ connectionString: neondb, ssl: { rejectUnauthorized: false } });

const res = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE 'pages%'");
console.log('Pages tables:', res.rows.map(r => r.table_name));

const vRes = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE '_pages%'");
console.log('_pages tables:', vRes.rows.map(r => r.table_name));

const cols = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'pages'");
console.log('Pages cols:', cols.rows.map(c => c.column_name));

await pool.end();
