const sharp = require('sharp')
const fs = require('fs')
const path = require('path')
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3')
const { query } = require('../src/lib/appointments/db.ts')

// Parse env manually if not set
function loadEnv() {
  for (const envName of ['.env.production', '.env.local', '.env']) {
    const p = path.join(__dirname, '..', envName)
    if (fs.existsSync(p)) {
      const content = fs.readFileSync(p, 'utf8')
      for (const line of content.split('\n')) {
        const trimmed = line.trim()
        if (!trimmed || trimmed.startsWith('#')) continue
        const eqIdx = trimmed.indexOf('=')
        if (eqIdx > 0) {
          const k = trimmed.slice(0, eqIdx).trim()
          let v = trimmed.slice(eqIdx + 1).trim()
          if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
            v = v.slice(1, -1)
          }
          if (!process.env[k]) process.env[k] = v
        }
      }
    }
  }
}
loadEnv()

async function main() {
  const imageUrl = 'https://pub-f92d69e5b7ba4c45b2d457879d95da3d.r2.dev/media/uploads/download-1794044693604.webp'
  const res = await fetch(imageUrl)
  const arrayBuffer = await res.arrayBuffer()
  const inputBuffer = Buffer.from(arrayBuffer)

  const meta = await sharp(inputBuffer).metadata()
  console.log('Original image:', meta.width, 'x', meta.height)

  // In the user's viewport screenshot, the circle is 572x572 centered around the face
  // The face is in the top-middle region (y: 120 to 692, x: 0 to 572)
  const size = meta.width // 572
  const top = Math.round(meta.height * 0.12) // ~122px down

  // Create circular SVG mask for 800x800
  const circleSvg = Buffer.from(
    '<svg width="800" height="800"><circle cx="400" cy="400" r="400" fill="white"/></svg>'
  )

  const croppedFaceBuffer = await sharp(inputBuffer)
    .extract({ left: 0, top, width: size, height: size })
    .resize(800, 800, { fit: 'cover' })
    .composite([{ input: circleSvg, blend: 'dest-in' }])
    .webp({ quality: 92 })
    .toBuffer()

  // Upload to R2
  const bucket = process.env.S3_BUCKET || 'raazi-cms-media'
  const endpoint = process.env.S3_ENDPOINT
  const accessKeyId = process.env.S3_ACCESS_KEY || process.env.S3_ACCESS_KEY_ID
  const secretAccessKey = process.env.S3_SECRET_KEY || process.env.S3_SECRET_ACCESS_KEY
  const region = process.env.S3_REGION || 'auto'
  const publicUrlBase = (
    process.env.CLOUDFLARE_R2_PUBLIC_URL ||
    'https://pub-f92d69e5b7ba4c45b2d457879d95da3d.r2.dev'
  ).replace(/\/$/, '')

  const s3 = new S3Client({
    region,
    endpoint,
    credentials: { accessKeyId, secretAccessKey }
  })

  const outputKey = `media/uploads/gulzar-abbasi-circle-${Date.now()}.webp`
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: outputKey,
      Body: croppedFaceBuffer,
      ContentType: 'image/webp',
      CacheControl: 'public, max-age=31536000, immutable',
    })
  )

  const finalUrl = `${publicUrlBase}/${outputKey}`
  console.log('Uploaded cropped image to R2:', finalUrl)

  // Update in payload_kv
  const kvRes = await query(`SELECT data FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1;`)
  const data = kvRes.rows[0].data
  if (data && data.managementLeadership && Array.isArray(data.managementLeadership.managementCommittee)) {
    data.managementLeadership.managementCommittee = data.managementLeadership.managementCommittee.map(m => {
      if (m.id === 'gulzar-abbasi') {
        return {
          ...m,
          photoUrl: finalUrl,
          photoShape: 'circle',
          frameShape: 'circle'
        }
      }
      return m
    })
    await query(`UPDATE payload_kv SET data = $1::jsonb WHERE key = 'website_content_studio_data'`, [JSON.stringify(data)])
    console.log('Successfully updated Gulzar Abbasi in payload_kv with cropped circular photo!')
  }
}

main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); })
