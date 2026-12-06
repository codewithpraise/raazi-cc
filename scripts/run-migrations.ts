try {
  process.loadEnvFile?.('.env.local')
} catch {}

import { getPayload } from 'payload'
import config from '@payload-config'

async function run() {
  console.log('Connecting to database via Payload...')
  const payload = await getPayload({ config })
  console.log('Database connected successfully!')
  
  if (typeof (payload.db as any).migrate === 'function') {
    console.log('Executing database migrations...')
    await (payload.db as any).migrate()
    console.log('Migrations executed successfully!')
  } else {
    console.log('Database initialized successfully with schema!')
  }
  process.exit(0)
}

run().catch((err) => {
  console.error('Migration execution error:', err)
  process.exit(1)
})
