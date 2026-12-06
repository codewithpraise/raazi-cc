try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import pg from 'pg';
const { Pool } = pg;

async function check() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URI, ssl: { rejectUnauthorized: false } });
  
  const nullDepts = await pool.query(`
    SELECT d.id, dl.name 
    FROM doctors d
    LEFT JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
    WHERE d.department_id IS NULL;
  `);
  console.log('Doctors with NULL department_id:', nullDepts.rows.length);
  for (const r of nullDepts.rows) {
    console.log(`- Doctor ${r.id}: ${r.name}`);
  }

  const untitledDepts = await pool.query(`
    SELECT dep.id, dep.slug, depl.name, depl._locale 
    FROM departments dep
    LEFT JOIN departments_locales depl ON depl._parent_id = dep.id
    WHERE depl.name IS NULL OR depl.name = '' OR depl.name ILIKE '%untitled%';
  `);
  console.log('Untitled departments in departments_locales:', untitledDepts.rows);

  await pool.end();
  process.exit(0);
}
check().catch(console.error);
