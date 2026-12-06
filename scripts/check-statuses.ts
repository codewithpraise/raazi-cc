try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import pg from 'pg';
const { Pool } = pg;

async function check() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URI, ssl: { rejectUnauthorized: false } });
  
  const deptStatus = await pool.query(`SELECT _status, count(*) FROM departments GROUP BY _status;`);
  console.log('Departments _status counts:', deptStatus.rows);

  const docStatus = await pool.query(`SELECT _status, count(*) FROM doctors GROUP BY _status;`);
  console.log('Doctors _status counts:', docStatus.rows);

  const servicesStatus = await pool.query(`SELECT _status, count(*) FROM services GROUP BY _status;`);
  console.log('Services _status counts:', servicesStatus.rows);

  await pool.end();
  process.exit(0);
}
check().catch(console.error);
