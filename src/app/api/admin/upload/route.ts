import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import sharp from 'sharp'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'

export const dynamic = 'force-dynamic'

// Max upload size: 10MB
const MAX_FILE_SIZE = 10 * 1024 * 1024

function getR2StorageConfig() {
  const bucket = process.env.S3_BUCKET || 'raazi-cms-media'
  const endpoint = process.env.S3_ENDPOINT
  const accessKeyId = process.env.S3_ACCESS_KEY || process.env.S3_ACCESS_KEY_ID
  const secretAccessKey = process.env.S3_SECRET_KEY || process.env.S3_SECRET_ACCESS_KEY
  const region = process.env.S3_REGION || 'auto'
  const publicUrl = (
    process.env.CLOUDFLARE_R2_PUBLIC_URL ||
    'https://pub-f92d69e5b7ba4c45b2d457879d95da3d.r2.dev'
  ).replace(/\/$/, '')

  if (endpoint && accessKeyId && secretAccessKey) {
    return {
      client: new S3Client({
        region,
        endpoint,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      }),
      bucket,
      publicUrl,
    }
  }
  return null
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || ''
    let buffer: Buffer | null = null
    let filename = `upload-${Date.now()}`
    let subfolder = 'uploads'

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData()
      const file = formData.get('file') as File | null
      const requestedFolder = formData.get('folder') as string | null
      if (requestedFolder && /^[a-zA-Z0-9_-]+$/.test(requestedFolder)) {
        subfolder = requestedFolder
      }

      if (!file) {
        return NextResponse.json({ success: false, error: 'No file uploaded' }, { status: 400 })
      }

      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json({ success: false, error: 'File size exceeds 10MB limit' }, { status: 400 })
      }

      const originalName = file.name || 'image.jpg'
      const baseName = path.parse(originalName).name.toLowerCase().replace(/[^a-z0-9_-]/g, '-')
      filename = `${baseName}-${Date.now()}`
      const arrayBuffer = await file.arrayBuffer()
      buffer = Buffer.from(arrayBuffer)
    } else if (contentType.includes('application/json')) {
      const body = await req.json()
      const { dataUrl, filename: requestedName, folder: requestedFolder } = body

      if (requestedFolder && /^[a-zA-Z0-9_-]+$/.test(requestedFolder)) {
        subfolder = requestedFolder
      }

      if (!dataUrl || typeof dataUrl !== 'string') {
        return NextResponse.json({ success: false, error: 'Invalid or missing dataUrl' }, { status: 400 })
      }

      const match = dataUrl.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/)
      if (!match || !match[2]) {
        return NextResponse.json({ success: false, error: 'Invalid base64 image data URL' }, { status: 400 })
      }

      const base64Data = match[2]
      buffer = Buffer.from(base64Data, 'base64')

      if (buffer.length > MAX_FILE_SIZE) {
        return NextResponse.json({ success: false, error: 'File size exceeds 10MB limit' }, { status: 400 })
      }

      if (requestedName && typeof requestedName === 'string') {
        const base = path.parse(requestedName).name.toLowerCase().replace(/[^a-z0-9_-]/g, '-')
        filename = `${base}-${Date.now()}`
      } else {
        filename = `upload-${Date.now()}`
      }
    } else {
      return NextResponse.json({ success: false, error: 'Unsupported Content-Type' }, { status: 400 })
    }

    if (!buffer) {
      return NextResponse.json({ success: false, error: 'Failed to extract image buffer' }, { status: 400 })
    }

    // Convert and optimize to webp using sharp in memory
    const outputFilename = `${filename}.webp`
    const optimizedWebpBuffer = await sharp(buffer)
      .rotate() // Auto-orient according to EXIF
      .webp({ quality: 88, effort: 4 })
      .toBuffer()

    const r2 = getR2StorageConfig()
    let publicUrl = ''

    if (r2) {
      // Primary: Upload directly to Cloudflare R2 bucket (safe for Vercel Serverless / AWS Lambda)
      const r2Key = `media/${subfolder}/${outputFilename}`
      await r2.client.send(
        new PutObjectCommand({
          Bucket: r2.bucket,
          Key: r2Key,
          Body: optimizedWebpBuffer,
          ContentType: 'image/webp',
          CacheControl: 'public, max-age=31536000, immutable',
        })
      )
      publicUrl = `${r2.publicUrl}/${r2Key}`
    }

    // Optional secondary: Also write locally if disk environment is writable (local dev)
    try {
      const targetDir = path.join(process.cwd(), 'public', 'media', subfolder)
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true })
      }
      const targetFilePath = path.join(targetDir, outputFilename)
      fs.writeFileSync(targetFilePath, optimizedWebpBuffer)
      if (!publicUrl) {
        publicUrl = `/media/${subfolder}/${outputFilename}`
      }
    } catch {
      // In read-only serverless environment (/var/task), local disk write fails harmlessly;
      // publicUrl is already served permanently via Cloudflare R2 CDN.
    }

    if (!publicUrl) {
      // Ultimate fallback if R2 was unconfigured and disk was read-only
      publicUrl = `data:image/webp;base64,${optimizedWebpBuffer.toString('base64')}`
    }

    return NextResponse.json({
      success: true,
      url: publicUrl,
      filename: outputFilename,
      size: optimizedWebpBuffer.length,
    })
  } catch (err: any) {
    console.error('[Upload API Error]:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to process and save image' },
      { status: 500 }
    )
  }
}

