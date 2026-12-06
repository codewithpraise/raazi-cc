import fs from 'fs'
import path from 'path'
import { getPayload } from 'payload'
import config from '../src/payload/payload.config'

async function cleanupMedia() {
  const root = path.resolve(process.cwd(), 'public/media')
  const mgmtDir = path.join(root, 'management')
  const bldgDir = path.join(root, 'building')

  console.log('Starting media cleanup...')

  // 1. Ensure canonical active files exist
  const zahidV8 = path.join(mgmtDir, 'engr-abu-umar-zahid-v8.webp')
  const zahidCanonical = path.join(mgmtDir, 'engr-abu-umar-zahid.webp')
  if (fs.existsSync(zahidV8)) {
    fs.copyFileSync(zahidV8, zahidCanonical)
    console.log('Canonicalized engr-abu-umar-zahid.webp')
  }

  const usmanV7 = path.join(mgmtDir, 'dr-usman-zafar-v7.webp')
  const usmanCanonical = path.join(mgmtDir, 'dr-usman-zafar.webp')
  if (fs.existsSync(usmanV7)) {
    fs.copyFileSync(usmanV7, usmanCanonical)
    console.log('Canonicalized dr-usman-zafar.webp')
  }

  const filesToDelete: string[] = []

  // 2. Scan building for test/concept renders
  if (fs.existsSync(bldgDir)) {
    const bldgFiles = fs.readdirSync(bldgDir)
    for (const f of bldgFiles) {
      if (f.startsWith('concept-render-gemini-')) {
        filesToDelete.push(path.join(bldgDir, f))
      }
    }
  }

  // 3. Scan management for -v[2-8] testing/experimental files
  if (fs.existsSync(mgmtDir)) {
    const mgmtFiles = fs.readdirSync(mgmtDir)
    for (const f of mgmtFiles) {
      if (/-v[2-8]\.(png|webp)$/i.test(f)) {
        filesToDelete.push(path.join(mgmtDir, f))
      }
    }
  }

  console.log(`Identified ${filesToDelete.length} extra/testing media files to remove:`)
  const deletedFilenames: string[] = []

  for (const filePath of filesToDelete) {
    const basename = path.basename(filePath)
    deletedFilenames.push(basename)
    try {
      fs.unlinkSync(filePath)
      console.log(`Deleted file on disk: ${basename}`)
    } catch (e) {
      console.warn(`Failed to delete ${basename}:`, (e as Error).message)
    }
  }

  // 4. Remove deleted files from PostgreSQL media table
  const payload = await getPayload({ config })
  console.log('Synchronizing PostgreSQL media table...')

  for (const filename of deletedFilenames) {
    try {
      const { docs } = await payload.find({
        collection: 'media',
        where: { filename: { equals: filename } },
        limit: 10,
      })
      for (const doc of docs) {
        await payload.delete({
          collection: 'media',
          id: doc.id,
        })
        console.log(`Removed media DB row for: ${filename} (id: ${doc.id})`)
      }
    } catch (err) {
      console.warn(`Error deleting DB row for ${filename}:`, (err as Error).message)
    }
  }

  console.log('Media cleanup completed successfully!')
  process.exit(0)
}

cleanupMedia().catch((err) => {
  console.error('Cleanup failed:', err)
  process.exit(1)
})
