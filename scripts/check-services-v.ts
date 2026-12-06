try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import pg from 'pg';
const { Pool } = pg;

async function check() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false }
  });
  const res = await pool.query(`SELECT id, parent_id, version_name FROM _services_v ORDER BY id;`);
  console.log('_services_v rows:', res.rows);

  const seqVal = await pool.query(`SELECT nextval('public._services_v_id_seq');`);
  console.log('Next val of _services_v_id_seq was:', seqVal.rows[0].nextval);

  await pool.end();
}
check().catch(console.error);
