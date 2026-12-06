try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import pg from 'pg';
const { Pool } = pg;

async function checkVersions() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false }
  });

  const res = await pool.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_name LIKE '%_v'
    ORDER BY table_name;
  `);
  console.log('Version tables:', res.rows.map(r => r.table_name));

  for (const table of res.rows.map(r => r.table_name)) {
    try {
      const maxRes = await pool.query(`SELECT max(id) as max_id FROM "${table}";`);
      const maxId = maxRes.rows[0].max_id || 0;
      const seqRes = await pool.query(`SELECT pg_get_serial_sequence('"${table}"', 'id') as seq;`);
      const seqName = seqRes.rows[0]?.seq;
      console.log(`Table ${table}: max_id = ${maxId}, sequence = ${seqName}`);
      if (seqName) {
        await pool.query(`SELECT setval('${seqName}', ${Math.max(Number(maxId), 1)}, true);`);
        console.log(`  -> Reset ${seqName} to ${Math.max(Number(maxId), 1)}`);
      }
    } catch (e: any) {
      console.log(`Table ${table} error:`, e.message);
    }
  }

  await pool.end();
}

checkVersions().catch(console.error);
