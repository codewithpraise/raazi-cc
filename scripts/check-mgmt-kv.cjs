const { query } = require('../src/lib/appointments/db.ts')

async function main() {
  const res = await query(`SELECT data->'managementLeadership' as ml FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1;`)
  const ml = res.rows[0]?.ml
  console.log('boardLeaders:', ml?.boardLeaders?.map(l => ({ id: l.id, name: l.name, photoUrl: l.photoUrl, shape: l.photoShape })))
  console.log('committee (all):', ml?.managementCommittee?.map(l => ({ id: l.id, name: l.name, photoUrl: l.photoUrl, shape: l.photoShape })))
  console.log('superintendents:', ml?.hospitalSuperintendence?.map(l => ({ id: l.id, name: l.name, photoUrl: l.photoUrl, shape: l.photoShape })))
}

main().catch(console.error)
