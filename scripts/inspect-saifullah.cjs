const { query } = require('../src/lib/appointments/db.ts')

async function main() {
  const docRes = await query("SELECT id, slug, image_url, card_image_url, status_tags FROM doctors WHERE slug ILIKE '%saif%'")
  console.log('doctors table:', JSON.stringify(docRes.rows, null, 2))

  const kvRes = await query("SELECT data->'doctorsList' as dl FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1")
  const dl = kvRes.rows[0]?.dl || []
  const found = dl.filter(d => (d.name||'').toLowerCase().includes('saif') || (d.name||'').toLowerCase().includes('qureshi'))
  console.log('kv doctorsList found:', JSON.stringify(found.map(d => ({ name: d.name, opdSchedule: d.opdSchedule, statusTags: d.statusTags })), null, 2))
}

main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); })
