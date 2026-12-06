const { query } = require('../src/lib/appointments/db.ts')

async function run() {
  const res = await query(`SELECT data FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1;`)
  if (!res.rows[0]) return console.log('No data')
  const d = res.rows[0].data
  if (d.managementLeadership?.managementCommittee) {
    for (const m of d.managementLeadership.managementCommittee) {
      if (!m.photoUrl || m.photoUrl.includes('silhouette') || m.photoUrl.includes('demi')) {
        m.photoShape = 'square'
      }
    }
  }
  await query(`UPDATE payload_kv SET data = $1 WHERE key = 'website_content_studio_data';`, [JSON.stringify(d)])
  console.log('Updated KV successfully')
}

run().catch(console.error)

