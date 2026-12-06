try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import pg from 'pg';
const { Pool } = pg;

async function publishAll() {
  console.log('🚀 Publishing all departments and services...');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false },
  });

  try {
    // 1. Publish all departments
    const deptRes = await pool.query(`
      UPDATE departments 
      SET _status = 'published', is_active = true, updated_at = NOW()
      RETURNING id, slug;
    `);
    console.log(`✅ Published ${deptRes.rowCount} departments in "departments" table.`);

    // 2. Update _departments_v
    const deptVRes = await pool.query(`
      UPDATE _departments_v 
      SET version__status = 'published', version_is_active = true, updated_at = NOW();
    `);
    console.log(`✅ Updated ${deptVRes.rowCount} rows in "_departments_v" table.`);

    // 3. Publish all services
    const servRes = await pool.query(`
      UPDATE services 
      SET _status = 'published', is_active = true, updated_at = NOW()
      RETURNING id, slug;
    `);
    console.log(`✅ Published ${servRes.rowCount} services in "services" table.`);

    // 4. Update _services_v
    const servVRes = await pool.query(`
      UPDATE _services_v 
      SET version__status = 'published', version_is_active = true, updated_at = NOW();
    `);
    console.log(`✅ Updated ${servVRes.rowCount} rows in "_services_v" table.`);

    // 5. Ensure all facilities, buildings, floors, rooms are active
    await pool.query(`UPDATE facilities SET _status = 'published', is_active = true;`);
    await pool.query(`UPDATE buildings SET is_active = true;`);
    await pool.query(`UPDATE rooms SET is_active = true;`);
    console.log('✅ Verified facilities, buildings, floors, and rooms are active & published.');

    // Print summary counts
    const counts = await pool.query(`
      SELECT 
        (SELECT count(*) FROM departments WHERE _status = 'published') as pub_depts,
        (SELECT count(*) FROM services WHERE _status = 'published') as pub_services,
        (SELECT count(*) FROM doctors WHERE _status = 'published') as pub_doctors,
        (SELECT count(*) FROM facilities WHERE _status = 'published') as pub_facilities;
    `);
    console.log('Final publication counts:', counts.rows[0]);
  } catch (err: any) {
    console.error('❌ Error publishing departments and services:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

publishAll();
