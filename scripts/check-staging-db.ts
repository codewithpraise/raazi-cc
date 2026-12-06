import './preload-env'
import { Pool } from 'pg'

const prodUri = process.env.DATABASE_URI || ''
const u = new URL(prodUri)
u.pathname = '/raazi_staging'
const stagingUri = u.toString()

async function check() {
  const pool = new Pool({ connectionString: stagingUri })
  try {
    const res = await pool.query('SELECT current_database(), current_user, NOW()')
    console.log('✅ Connected to separate staging database:', res.rows[0])
  } catch (err: any) {
    console.error('❌ Connection failed:', err.message)
  } finally {
    await pool.end()
  }
}

check()
