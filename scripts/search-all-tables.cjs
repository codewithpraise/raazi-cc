const { Pool } = require('pg');

const prodDbUrl = (process.env.DATABASE_URI || '');
const stagingDbUrl = (process.env.DATABASE_URI || '');

async function check() {
  const poolProd = new Pool({ connectionString: prodDbUrl });
  const poolStaging = new Pool({ connectionString: stagingDbUrl });
  
  console.log('Checking payload_kv in neondb:');
  const kvProd = await poolProd.query('SELECT key FROM payload_kv');
  console.log('neondb keys:', kvProd.rows.map(r => r.key));
  for (const r of kvProd.rows) {
    const val = await poolProd.query('SELECT data FROM payload_kv WHERE key = $1', [r.key]);
    const str = JSON.stringify(val.rows[0].data);
    if (str.includes('dr-qurat-ul-ain-radiologist-1793891508070.webp')) {
      console.log('Found upload in neondb key:', r.key);
    }
  }

  console.log('Checking payload_kv in raazi_staging:');
  const kvStag = await poolStaging.query('SELECT key FROM payload_kv');
  console.log('staging keys:', kvStag.rows.map(r => r.key));
  for (const r of kvStag.rows) {
    const val = await poolStaging.query('SELECT data FROM payload_kv WHERE key = $1', [r.key]);
    const str = JSON.stringify(val.rows[0].data);
    if (str.includes('dr-qurat-ul-ain-radiologist-1793891508070.webp')) {
      console.log('Found upload in raazi_staging key:', r.key);
    }
  }

  // Also search ALL tables in neondb for that string!
  console.log('Searching all text/json columns in neondb...');
  const searchSql = `
    SELECT table_name, column_name 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND data_type IN ('text', 'character varying', 'json', 'jsonb');
  `;
  const cols = await poolProd.query(searchSql);
  for (const c of cols.rows) {
    try {
      const q = await poolProd.query(`SELECT 1 FROM "${c.table_name}" WHERE CAST("${c.column_name}" AS text) LIKE '%dr-qurat-ul-ain-radiologist-1793891508070.webp%' LIMIT 1;`);
      if (q.rows.length > 0) {
        console.log(`FOUND in neondb -> table: ${c.table_name}, column: ${c.column_name}`);
      }
    } catch {}
  }

  console.log('Searching all text/json columns in raazi_staging...');
  const colsStag = await poolStaging.query(searchSql);
  for (const c of colsStag.rows) {
    try {
      const q = await poolStaging.query(`SELECT 1 FROM "${c.table_name}" WHERE CAST("${c.column_name}" AS text) LIKE '%dr-qurat-ul-ain-radiologist-1793891508070.webp%' LIMIT 1;`);
      if (q.rows.length > 0) {
        console.log(`FOUND in raazi_staging -> table: ${c.table_name}, column: ${c.column_name}`);
      }
    } catch {}
  }

  await poolProd.end();
  await poolStaging.end();
}

check().catch(console.error);

