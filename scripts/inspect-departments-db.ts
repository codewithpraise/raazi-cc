try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import pg from 'pg';
const { Pool } = pg;

async function check() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false }
  });

  const tables = await pool.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name LIKE '%department%'
    ORDER BY table_name;
  `);
  console.log('Department tables:', tables.rows.map(r => r.table_name));

  for (const t of tables.rows) {
    const cols = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = $1
      ORDER BY ordinal_position;
    `, [t.table_name]);
    console.log(`\nColumns for ${t.table_name}:`, cols.rows.map(r => r.column_name).join(', '));

    const sample = await pool.query(`SELECT * FROM "${t.table_name}" LIMIT 3;`);
    console.log(`Sample rows for ${t.table_name}:`, sample.rows);
  }

  // Also check doctors table relationship to departments
  const docRel = await pool.query(`
    SELECT id, name, department_id FROM doctors LIMIT 5;
  `);
  console.log('\nDoctor department_id sample:', docRel.rows);

  await pool.end();
}
check().catch(console.error);
