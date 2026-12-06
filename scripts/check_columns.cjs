const { Client } = require('pg');
async function run() {
  const client = new Client({
    connectionString: (process.env.DATABASE_URI || '')
  });
  await client.connect();
  const res = await client.query("SELECT DISTINCT value FROM doctors_opd_schedule_days LIMIT 20;");
  console.log('Sample day values:', res.rows.map(r => r.value));
  await client.end();
}
run().catch(console.error);
