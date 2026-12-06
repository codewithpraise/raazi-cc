try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import pg from 'pg';
const { Pool } = pg;

async function fixMediaSchema() {
  console.log('🔧 Fixing PostgreSQL schema for "media" table...');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await pool.query(`
      ALTER TABLE media ADD COLUMN IF NOT EXISTS prefix character varying;
      ALTER TABLE media ADD COLUMN IF NOT EXISTS _objectkey character varying;
    `);
    console.log('✅ Columns "prefix" and "_objectkey" added/verified on "media" table.');

    const res = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'media'
      ORDER BY ordinal_position;
    `);
    console.log('Current media table columns:', res.rows.map(r => r.column_name).join(', '));
  } catch (err: any) {
    console.error('❌ Failed to update media schema:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

fixMediaSchema();
