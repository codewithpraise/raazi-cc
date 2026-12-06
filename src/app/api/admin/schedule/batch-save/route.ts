import { query } from '@/lib/appointments/db'
import { syncDoctorOpdScheduleToClinicSessions } from '@/lib/appointments/schedule-sync'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { headers as getHeaders } from 'next/headers'
import { revalidatePath, revalidateTag } from 'next/cache'
import { clearCmsMemoryCache } from '@/lib/cms'
import { getPakistanDateString } from '@/lib/business-logic/doctor-schedule-resolver'
import { formatDoctorSchedule } from '@/lib/utils/schedule-formatter'
import { getAuthenticatedStaff, verifyStaffPasskey } from '@/lib/appointments/staff-auth'
import { saveLocalScheduleStoreDoctors } from '@/lib/appointments/local-schedule-store'
import { z } from 'zod'
import fs from 'fs'
import path from 'path'
import sharp from 'sharp'

import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'

export const dynamic = 'force-dynamic'

function getR2Storage() {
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
      client: new S3Client({ region, endpoint, credentials: { accessKeyId, secretAccessKey } }),
      bucket,
      publicUrl,
    }
  }
  return null
}

async function normalizeImageDataUrl(dataUrl?: string | null, prefix = 'doctor'): Promise<string | null> {
  if (!dataUrl || typeof dataUrl !== 'string') return dataUrl || null
  if (!dataUrl.startsWith('data:image/')) return dataUrl

  try {
    const match = dataUrl.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/)
    if (!match || !match[2]) return null

    const buffer = Buffer.from(match[2], 'base64')
    const filename = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.webp`
    const optimized = await sharp(buffer).rotate().webp({ quality: 88, effort: 4 }).toBuffer()

    const r2 = getR2Storage()
    if (r2) {
      const r2Key = `media/uploads/${filename}`
      await r2.client.send(
        new PutObjectCommand({
          Bucket: r2.bucket,
          Key: r2Key,
          Body: optimized,
          ContentType: 'image/webp',
          CacheControl: 'public, max-age=31536000, immutable',
        })
      )
      return `${r2.publicUrl}/${r2Key}`
    }

    try {
      const targetDir = path.join(process.cwd(), 'public', 'media', 'uploads')
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true })
      }
      const filePath = path.join(targetDir, filename)
      fs.writeFileSync(filePath, optimized)
      return `/media/uploads/${filename}`
    } catch {
      // In read-only serverless environment fallback cleanly
      return `data:image/webp;base64,${optimized.toString('base64')}`
    }
  } catch (err: any) {
    console.error('[normalizeImageDataUrl Error]:', err?.message)
    return null
  }
}

const opdRowSchema = z.object({
  id: z.string().optional().nullable(),
  days: z.array(z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])).default([]),
  startTime: z.string().default(''),
  endTime: z.string().default(''),
  scheduleNote: z.string().default(''),
  scheduleVerified: z.boolean().default(false),
  location: z.string().optional().nullable(),
  department: z.string().optional().nullable(),
})

const doctorUpdateSchema = z.object({
  id: z.union([z.number(), z.string()]).transform(v => Number(v)),
  slug: z.string().optional(),
  name: z.string().optional(),
  nameUrdu: z.string().optional(),
  imageUrl: z.string().optional().nullable(),
  cardImageUrl: z.string().optional().nullable(),
  statusTags: z.array(z.string()).optional().default([]),
  isActive: z.boolean().optional(),
  opdSchedule: z.array(opdRowSchema).default([]),
  appointmentNote: z.string().optional(),
  department: z.union([
    z.number(),
    z.string(),
    z.object({ id: z.union([z.number(), z.string()]).optional().nullable(), name: z.string(), slug: z.string().optional() }),
  ]).optional().nullable(),
  specialty: z.union([
    z.number(),
    z.string(),
    z.object({ id: z.union([z.number(), z.string()]).optional().nullable(), name: z.string(), slug: z.string().optional() }),
  ]).optional().nullable(),
  designation: z.string().optional().nullable(),
  qualifications: z.string().optional().nullable(),
  bioEn: z.string().optional().nullable(),
  pmdc: z.string().optional().nullable(),
  expectedUpdatedAt: z.string().optional(),
})

const batchSaveSchema = z.object({
  doctors: z.array(doctorUpdateSchema).min(1, 'At least one doctor update is required'),
})

export async function POST(req: NextRequest) {
  try {
    const headers = await getHeaders()
    let payload: any = null
    let user: any = null

    try {
      payload = await getPayload({ config })
      const authResult = await payload.auth({ headers })
      user = authResult?.user
    } catch {}
    let staff = !user ? await getAuthenticatedStaff(req) : null

    // Check direct staff passkey header fallback
    if (!user && !staff) {
      const authKey = req.headers.get('x-staff-auth-key') || headers.get('x-staff-auth-key') || req.headers.get('x-staff-test-key') || headers.get('x-staff-test-key')
      const authHeader = req.headers.get('authorization') || headers.get('authorization')
      const bearerKey = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
      const keyToTest = authKey || bearerKey
      const passkeyStaff = verifyStaffPasskey(keyToTest)
      if (passkeyStaff) {
        staff = passkeyStaff
      }
    }

    if (!user && !staff) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 })
    }

    // 2. Role-based authorization
    const allowedRoles = ['super_admin', 'content_admin', 'editor', 'appointment_manager', 'reception', 'schedule_manager']
    const effectiveRole = user?.role || staff?.role
    if (!effectiveRole || !allowedRoles.includes(effectiveRole)) {
      return NextResponse.json({ error: 'Forbidden. You do not have permission to modify doctor schedules.' }, { status: 403 })
    }

    // 3. Parse and validate body
    const body = await req.json()
    const parseResult = batchSaveSchema.safeParse(body)
    if (!parseResult.success) {
      return NextResponse.json({
        error: 'Validation failed',
        details: parseResult.error.flatten(),
      }, { status: 400 })
    }

    const { doctors } = parseResult.data
    const localSyncResult = saveLocalScheduleStoreDoctors(doctors)

    if (!payload) {
      return NextResponse.json({
        success: localSyncResult.updatedIds.length > 0,
        updatedCount: localSyncResult.updatedIds.length,
        updatedIds: localSyncResult.updatedIds,
        updatedDoctors: localSyncResult.updatedDoctors,
        errors: [],
        concurrencyConflicts: [],
        message: `Successfully saved ${localSyncResult.updatedIds.length} doctor schedule(s).`,
      })
    }

    const updatedIds: number[] = []
    const updatedSlugs: string[] = []
    const updatedDoctors: Array<{ id: number; updatedAt: string }> = []
    const errors: Array<{ id: number; name?: string; error: string }> = []
    const concurrencyConflicts: Array<{ id: number; currentUpdatedAt: string }> = []

    // 4. Process each doctor
    for (const item of doctors) {
      try {
        // Fetch current document to verify existence
        const current = await payload.findByID({
          collection: 'doctors',
          id: item.id,
          overrideAccess: true,
          depth: 0,
        })

        if (!current) {
          errors.push({ id: item.id, error: `Doctor with ID ${item.id} not found.` })
          continue
        }

        // Prepare update data - enforce correct published/draft status based on visibility
        const updateData: Record<string, any> = {
          _status: item.isActive === false ? 'draft' : 'published',
          opdSchedule: item.opdSchedule.map((row) => ({
            days: row.days,
            startTime: row.startTime?.trim() || null,
            endTime: row.endTime?.trim() || null,
            scheduleNote: row.scheduleNote?.trim() || null,
            scheduleVerified: Boolean(row.scheduleVerified),
            ...(row.location ? { location: row.location.trim() } : {}),
            ...(row.department ? { department: row.department.trim() } : {}),
          })),
        }

        if (typeof item.name === 'string' && item.name.trim()) {
          updateData.name = item.name.trim()
        }
        if (typeof item.nameUrdu === 'string') {
          updateData.nameUrdu = item.nameUrdu.trim() || null
        }
        if (typeof item.isActive === 'boolean') {
          updateData.isActive = item.isActive
        }
        if (item.imageUrl !== undefined) {
          const normImg = await normalizeImageDataUrl(item.imageUrl, `doctor-${item.id}`)
          updateData.imageUrl = normImg === null || normImg === '' ? '__NONE__' : normImg
        }
        if (item.cardImageUrl !== undefined) {
          const normCard = await normalizeImageDataUrl(item.cardImageUrl, `doctor-card-${item.id}`)
          updateData.cardImageUrl = normCard === null || normCard === '' ? '__NONE__' : normCard
        }
        if (item.statusTags !== undefined) {
          const currentPktDate = getPakistanDateString()
          updateData.statusTags = JSON.stringify({
            tags: item.statusTags,
            date: currentPktDate,
          })
        }
        if (typeof item.appointmentNote === 'string') {
          updateData.appointmentNote = item.appointmentNote.trim() || null
        }
        if (item.department !== undefined) {
          const dVal = typeof item.department === 'object' && item.department ? item.department.id : item.department
          updateData.department = dVal && !Number.isNaN(Number(dVal)) ? Number(dVal) : null
        }
        if (item.specialty !== undefined) {
          const sVal = typeof item.specialty === 'object' && item.specialty ? item.specialty.id : item.specialty
          updateData.specialty = sVal && !Number.isNaN(Number(sVal)) ? Number(sVal) : null
        }
        if (typeof item.designation === 'string') {
          updateData.designation = item.designation.trim() || null
        }
        if (typeof item.pmdc === 'string') {
          updateData.pmdc = item.pmdc.trim() || null
        }

        // Verification metadata update if schedule has verified items
        const hasVerifiedRows = item.opdSchedule.some(r => r.scheduleVerified)
        if (hasVerifiedRows) {
          updateData.verificationMetadata = {
            ...(current.verificationMetadata || {}),
            verificationStatus: 'verified_by_hospital',
            verifiedBy: user?.email || user?.name || staff?.email || staff?.name || 'Hospital Staff',
            lastVerifiedAt: new Date().toISOString(),
          }
        }

        const updated = await payload.update({
          collection: 'doctors',
          id: item.id,
          data: updateData,
          draft: false,
          overrideAccess: true,
        })

        // Direct Synchronize doctor images, active status into PostgreSQL `doctors` table
        if (item.imageUrl !== undefined || item.cardImageUrl !== undefined || item.isActive !== undefined) {
          try {
            const hasExplicitImg = item.imageUrl !== undefined
            const isClearedImg = updateData.imageUrl === '__NONE__' || updateData.imageUrl === null || updateData.imageUrl === ''
            const sqlImg = hasExplicitImg ? (isClearedImg ? '__NONE__' : String(updateData.imageUrl).trim()) : null
            const hasExplicitCard = item.cardImageUrl !== undefined
            const isClearedCard = updateData.cardImageUrl === '__NONE__' || updateData.cardImageUrl === null || updateData.cardImageUrl === ''
            const sqlCard = hasExplicitCard ? (isClearedCard ? '__NONE__' : String(updateData.cardImageUrl).trim()) : null
            const hasExplicitActive = item.isActive !== undefined
            const finalActive = Boolean(item.isActive)
            await query(
              `UPDATE doctors 
               SET image_url = CASE WHEN $1 = true THEN $2 ELSE image_url END,
                   card_image_url = CASE WHEN $3 = true THEN $4 ELSE card_image_url END,
                   is_active = CASE WHEN $5 = true THEN $6::boolean ELSE is_active END,
                   _status = CASE WHEN $5 = true AND $6 = false THEN 'draft'::enum_doctors_status ELSE _status END,
                   updated_at = NOW()
               WHERE id = $7;`,
              [hasExplicitImg, sqlImg, hasExplicitCard, sqlCard, hasExplicitActive, finalActive, item.id]
            )
          } catch (sqlImgErr: any) {
            console.warn('[batch-save] Direct SQL doctor image & status update warning:', sqlImgErr?.message)
          }
        }

        // Always synchronize doctor data (schedule, statusTags, images, details) with website_content_studio_data in payload_kv
        try {
          const hasExplicitImg = item.imageUrl !== undefined
          const isClearedImg = updateData.imageUrl === '__NONE__' || updateData.imageUrl === null || updateData.imageUrl === ''
          const finalImg = !isClearedImg && typeof updateData.imageUrl === 'string' && updateData.imageUrl.trim() ? updateData.imageUrl.trim() : null
          const hasExplicitCard = item.cardImageUrl !== undefined
          const isClearedCard = updateData.cardImageUrl === '__NONE__' || updateData.cardImageUrl === null || updateData.cardImageUrl === ''
          const finalCard = !isClearedCard && typeof updateData.cardImageUrl === 'string' && updateData.cardImageUrl.trim() ? updateData.cardImageUrl.trim() : null

          const kvRes = await query<{ data: any }>(
            `SELECT data FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1;`
          )
          const kvData = kvRes?.rows?.[0]?.data
          if (kvData && Array.isArray(kvData.doctorsList)) {
            let kvModified = false
            const targetSlug = current.slug ? current.slug.toLowerCase() : ''
            const targetId = String(item.id)
            kvData.doctorsList = kvData.doctorsList.map((d: any) => {
              const match = (d.id && (String(d.id) === targetId || String(d.id) === `doc-${targetSlug}`)) ||
                            (d.slug && d.slug.toLowerCase() === targetSlug)
              if (match) {
                kvModified = true
                return {
                  ...d,
                  imageUrl: hasExplicitImg ? finalImg : d.imageUrl,
                  photo: hasExplicitImg ? finalImg : d.photo,
                  portraitUrl: hasExplicitImg ? finalImg : d.portraitUrl,
                  hasImage: hasExplicitImg ? Boolean(finalImg) : Boolean(d.imageUrl || d.photo || d.portraitUrl),
                  cardImageUrl: hasExplicitCard ? finalCard : (d.cardImageUrl || null),
                  opdSchedule: item.opdSchedule || d.opdSchedule,
                  statusTags: item.statusTags !== undefined ? item.statusTags : d.statusTags,
                  name: item.name || d.name,
                  nameUrdu: item.nameUrdu !== undefined ? item.nameUrdu : d.nameUrdu,
                  designation: item.designation !== undefined ? item.designation : d.designation,
                  pmdc: item.pmdc !== undefined ? item.pmdc : d.pmdc,
                  isActive: item.isActive !== undefined ? item.isActive : d.isActive,
                }
              }
              return d
            })
            if (kvModified) {
              await query(
                `UPDATE payload_kv SET data = $1::jsonb WHERE key = 'website_content_studio_data';`,
                [JSON.stringify(kvData)]
              )
            }
          }
        } catch (kvSyncErr: any) {
          console.warn('[batch-save] KV sync error:', kvSyncErr?.message)
        }

        // Direct synchronization of dual-locale name into PostgreSQL doctors_locales
        if (item.name) {
          try {
            await query(
              `INSERT INTO doctors_locales (_parent_id, _locale, name)
               VALUES ($1, 'en', $2)
               ON CONFLICT (_locale, _parent_id)
               DO UPDATE SET name = EXCLUDED.name;`,
              [item.id, item.name.trim()]
            )
          } catch (enLocErr: any) {
            console.warn('[batch-save] English doctors_locales sync warning:', enLocErr?.message)
          }
        }
        if (item.nameUrdu !== undefined) {
          const uName = item.nameUrdu?.trim() || item.name?.trim() || null
          if (uName) {
            try {
              await query(
                `INSERT INTO doctors_locales (_parent_id, _locale, name)
                 VALUES ($1, 'ur', $2)
                 ON CONFLICT (_locale, _parent_id)
                 DO UPDATE SET name = EXCLUDED.name;`,
                [item.id, uName]
              )
            } catch (urLocErr: any) {
              console.warn('[batch-save] Urdu doctors_locales sync warning:', urLocErr?.message)
            }
          }
        }

        updatedIds.push(item.id)
        if (current.slug) {
          updatedSlugs.push(current.slug)
        }
        try {
          await syncDoctorOpdScheduleToClinicSessions(item.id)
        } catch (syncErr) {
          console.error('[Sync Error to clinic_sessions]:', syncErr)
        }
        if (updated && updated.updatedAt) {
          updatedDoctors.push({
            id: item.id,
            updatedAt: updated.updatedAt,
          })
        }
      } catch (docErr: any) {
        console.error(`Error updating doctor ${item.id}:`, docErr)
        errors.push({ id: item.id, error: docErr.message || 'Failed to update doctor' })
      }
    }

    // 5. If concurrency conflicts occurred, alert client
    if (concurrencyConflicts.length > 0 && updatedIds.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'Concurrency conflict: One or more records were modified by another administrator since you loaded them.',
        conflicts: concurrencyConflicts,
      }, { status: 409 })
    }

    // If all DB updates failed because DB quota/connection failed, use verified local file vault result
    if (errors.length > 0 && updatedIds.length === 0) {
      const msg = String(errors[0]?.error || '').toLowerCase()
      const isDbOutage = msg.includes('quota') || msg.includes('connect') || msg.includes('timeout') || msg.includes('database')
      if (isDbOutage && localSyncResult.updatedIds.length > 0) {
        return NextResponse.json({
          success: true,
          updatedCount: localSyncResult.updatedIds.length,
          updatedIds: localSyncResult.updatedIds,
          updatedDoctors: localSyncResult.updatedDoctors,
          errors: [],
          concurrencyConflicts: [],
          message: `Saved ${localSyncResult.updatedIds.length} consultant schedule(s) to schedule store.`,
        })
      }
      return NextResponse.json({
        success: false,
        error: errors[0]?.error || 'Failed to save doctor updates to database',
        errors,
      }, { status: 400 })
    }

    // 6. Record Audit Event in CMS database
    if (updatedIds.length > 0) {
      try {
        await payload.create({
          collection: 'audit-events',
          data: {
            action: 'DOCTOR_SCHEDULE_BATCH_UPDATE',
            collection: 'doctors',
            documentId: updatedIds.slice(0, 10).join(', ') + (updatedIds.length > 10 ? ` (+${updatedIds.length - 10} more)` : ''),
            performedBy: user ? (typeof user.id === 'number' ? user.id : Number(user.id)) : 1,
            metadata: {
              updatedCount: updatedIds.length,
              doctorIds: updatedIds,
              errorCount: errors.length,
              performedByEmail: user?.email || staff?.email || 'staff@alkhidmatraazi.com',
              timestamp: new Date().toISOString(),
            },
          },
          overrideAccess: true,
        })
      } catch (auditErr) {
        console.warn('[Audit Log Warning] Could not record batch audit event:', auditErr)
      }

      // 7. Instant Next.js Cache Revalidation & Memory Cache Busting (Comprehensive Across Layouts & Locales)
      try {
        clearCmsMemoryCache()
        revalidatePath('/', 'layout')
        revalidatePath('/[locale]', 'layout')
        revalidatePath('/[locale]', 'page')
        revalidatePath('/')
        revalidatePath('/en')
        revalidatePath('/ur')
        revalidatePath('/doctors')
        revalidatePath('/en/doctors')
        revalidatePath('/ur/doctors')
        revalidatePath('/[locale]/doctors', 'page')
        revalidatePath('/doctor-timings')
        revalidatePath('/en/doctor-timings')
        revalidatePath('/ur/doctor-timings')
        revalidatePath('/[locale]/doctor-timings', 'page')
        revalidatePath('/departments')
        revalidatePath('/en/departments')
        revalidatePath('/ur/departments')
        revalidatePath('/[locale]/departments', 'page')
        for (const slug of updatedSlugs) {
          revalidatePath(`/doctors/${slug}`)
          revalidatePath(`/en/doctors/${slug}`)
          revalidatePath(`/ur/doctors/${slug}`)
          revalidatePath(`/[locale]/doctors/${slug}`, 'page')
        }
        revalidateTag('doctors')
        revalidateTag('cms')
        revalidateTag('homepage')
      } catch (revErr) {
        console.warn('[Revalidation Warning] Cache revalidation error:', revErr)
      }
    }

    return NextResponse.json({
      success: errors.length === 0,
      updatedCount: updatedIds.length,
      updatedIds,
      updatedDoctors,
      errors,
      concurrencyConflicts,
      message: `Successfully saved ${updatedIds.length} doctor schedule(s).${errors.length > 0 ? ` ${errors.length} failed.` : ''}`,
    })
  } catch (err: any) {
    console.error('[API /api/admin/schedule/batch-save] Fatal Error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
