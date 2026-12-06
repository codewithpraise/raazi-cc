import { getPayload } from 'payload'
import config from '../src/payload/payload.config'

async function removeCareers() {
  const payload = await getPayload({ config })
  console.log('Removing unrequested careers from database...')

  const { docs } = await payload.find({
    collection: 'careers',
    limit: 100,
  })

  console.log(`Found ${docs.length} career records in database.`)
  for (const doc of docs) {
    console.log(`Deleting career: ${doc.title} (${doc.id})`)
    await payload.delete({
      collection: 'careers',
      id: doc.id,
    })
  }

  console.log('All unrequested career vacancies deleted from database.')
  process.exit(0)
}

removeCareers().catch((err) => {
  console.error('Failed to remove careers:', err)
  process.exit(1)
})
