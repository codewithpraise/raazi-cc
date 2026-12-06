const { Pool } = require('pg');
const fs = require('fs');

const env = fs.readFileSync('.env.local', 'utf8');
const match = env.match(/DATABASE_URI=["']?([^"'\r\n]+)/);
if (!match) {
  console.error('DATABASE_URI not found');
  process.exit(1);
}

const pool = new Pool({ connectionString: match[1] });

async function run() {
  console.log('Connecting to database...');
  await pool.query(`
    ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS theme_mode varchar DEFAULT 'system';
    ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS theme_mode_policy varchar DEFAULT 'allow_toggle';
    ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS primary_color_preset varchar DEFAULT 'clinical_blue';
    ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS custom_primary_color varchar;
    ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS emergency_color varchar DEFAULT '#C8102E';
    ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS border_radius_style varchar DEFAULT 'rounded_modern';
  `);

  console.log('Successfully staged theme columns on site_settings table.');

  const res = await pool.query(`
    SELECT column_name, data_type, column_default 
    FROM information_schema.columns 
    WHERE table_name = 'site_settings'
  `);
  console.log('Updated columns:', res.rows.map(r => `${r.column_name} (${r.data_type})`));

  await pool.end();
}

run().catch(err => {
  console.error('Migration failed:', err);
  pool.end();
  process.exit(1);
});
