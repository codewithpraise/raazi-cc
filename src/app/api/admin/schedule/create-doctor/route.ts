import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { headers as getHeaders } from 'next/headers'
import { revalidatePath, revalidateTag } from 'next/cache'
import { getAuthenticatedStaff, verifyStaffPasskey } from '@/lib/appointments/staff-auth'
import { query } from '@/lib/appointments/db'
import { syncDoctorOpdScheduleToClinicSessions } from '@/lib/appointments/schedule-sync'
import { clearCmsMemoryCache } from '@/lib/cms'
import { loadMasterCatalog, mergeMasterCatalogIntoLists, upsertMasterCatalogEntry } from '@/lib/appointments/local-schedule-store'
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
    const client = new S3Client({
      region,
      endpoint,
      credentials: { accessKeyId, secretAccessKey },
    })
    return { client, bucket, publicUrl }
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

const createDoctorSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  nameUrdu: z.string().trim().max(120).optional().nullable(),
  gender: z.enum(['male', 'female']).optional().default('male'),
  department: z.union([
    z.number(),
    z.string(),
    z.object({ id: z.union([z.number(), z.string()]).optional(), name: z.string(), slug: z.string().optional() }),
  ]).optional().nullable(),
  specialty: z.union([
    z.number(),
    z.string(),
    z.object({ id: z.union([z.number(), z.string()]).optional(), name: z.string(), slug: z.string().optional() }),
  ]).optional().nullable(),
  newDepartmentName: z.string().trim().max(120).optional().nullable(),
  newDepartmentUrdu: z.string().trim().max(120).optional().nullable(),
  newDepartmentRosterBlock: z.union([z.number(), z.string()]).optional().nullable(),
  newSpecialtyName: z.string().trim().max(120).optional().nullable(),
  newSpecialtyUrdu: z.string().trim().max(120).optional().nullable(),
  newLocationValue: z.string().trim().max(100).optional().nullable(),
  newLocationLabel: z.string().trim().max(120).optional().nullable(),
  designation: z.string().trim().max(120).optional().nullable(),
  qualifications: z.string().trim().max(240).optional().nullable(),
  bioEn: z.string().trim().max(2000).optional().nullable(),
  pmdc: z.string().trim().max(50).optional().nullable(),
  imageUrl: z.string().trim().optional().nullable(),
  room: z.string().trim().max(100).optional().nullable(),
  isActive: z.boolean().default(true),
  opdSchedule: z.array(opdRowSchema).default([]),
})

function sanitizeText(input?: string | null): string | null {
  if (!input) return null
  return input.replace(/[<>]/g, '').trim() || null
}

function generateSlugFromName(name: string): string {
  const clean = name
    .toLowerCase()
    .replace(/^(dr\.|prof\.|assoc\.|asst\.|brig\.)\s+/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return clean || `doc-${Date.now()}`
}

export async function POST(req: NextRequest) {
  try {
    const headers = await getHeaders()
    const payload = await getPayload({ config })

    // 1. Verify user session via Payload CMS or Appointment System Staff token
    let user: any = null
    try {
      const authResult = await payload.auth({ headers })
      user = authResult?.user
    } catch {}
    let staff = !user ? await getAuthenticatedStaff(req) : null

    // Check direct staff passkey header fallback (matching batch-save)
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
      return NextResponse.json({ error: 'Forbidden. You do not have permission to add doctors.' }, { status: 403 })
    }

    // 3. Parse and validate body
    const body = await req.json()
    const parseResult = createDoctorSchema.safeParse(body)
    if (!parseResult.success) {
      return NextResponse.json({
        error: 'Validation failed',
        details: parseResult.error.flatten(),
      }, { status: 400 })
    }

    const data = parseResult.data
    const cleanName = sanitizeText(data.name)!
    const baseSlug = generateSlugFromName(cleanName)
    let slug = baseSlug

    // Slug collision avoidance: check if slug exists in doctors table and deduplicate with numeric suffix
    try {
      const checkRes = await query<{ count: string }>(
        `SELECT COUNT(*)::text as count FROM doctors WHERE slug = $1;`,
        [slug]
      )
      if (Number(checkRes?.rows?.[0]?.count || 0) > 0) {
        let suffix = 2
        while (true) {
          const candidate = `${baseSlug}-${suffix}`
          const candCheck = await query<{ count: string }>(
            `SELECT COUNT(*)::text as count FROM doctors WHERE slug = $1;`,
            [candidate]
          )
          if (Number(candCheck?.rows?.[0]?.count || 0) === 0) {
            slug = candidate
            break
          }
          suffix++
          if (suffix > 50) {
            slug = `${baseSlug}-${Date.now()}`
            break
          }
        }
      }
    } catch (slugErr: any) {
      console.warn('[create-doctor] Slug collision check warning:', slugErr?.message)
      slug = `${baseSlug}-${Date.now()}`
    }

    // Optional on-the-fly catalog creation for location, department, and specialty
    if (data.newLocationValue) {
      upsertMasterCatalogEntry('location', {
        value: data.newLocationValue,
        label: data.newLocationLabel || data.newLocationValue,
      })
    }

    let createdCustomDept: any = null
    if (data.newDepartmentName) {
      createdCustomDept = upsertMasterCatalogEntry('department', {
        name: data.newDepartmentName,
        nameUrdu: data.newDepartmentUrdu || '',
        rosterBlock: data.newDepartmentRosterBlock,
      })
    } else if (data.department && typeof data.department === 'object' && data.department.name) {
      createdCustomDept = upsertMasterCatalogEntry('department', data.department)
    } else if (typeof data.department === 'string' && data.department.trim() && Number.isNaN(Number(data.department))) {
      createdCustomDept = upsertMasterCatalogEntry('department', { name: data.department.trim() })
    }

    let createdCustomSpec: any = null
    if (data.newSpecialtyName) {
      createdCustomSpec = upsertMasterCatalogEntry('specialty', {
        name: data.newSpecialtyName,
        nameUrdu: data.newSpecialtyUrdu || '',
      })
    } else if (data.specialty && typeof data.specialty === 'object' && data.specialty.name) {
      createdCustomSpec = upsertMasterCatalogEntry('specialty', data.specialty)
    } else if (typeof data.specialty === 'string' && data.specialty.trim() && Number.isNaN(Number(data.specialty))) {
      createdCustomSpec = upsertMasterCatalogEntry('specialty', { name: data.specialty.trim() })
    }

    // Foreign key validation: validate department and specialty IDs against tables before assignment
    let validDeptId: number | null = createdCustomDept?.id ? Number(createdCustomDept.id) : null
    if (createdCustomDept?.id) {
      try {
        await query(
          `INSERT INTO departments (id, slug, created_at, updated_at) VALUES ($1, $2, NOW(), NOW()) ON CONFLICT (slug) DO NOTHING;`,
          [createdCustomDept.id, createdCustomDept.slug]
        )
        await query(
          `INSERT INTO departments_locales (_parent_id, _locale, name) VALUES ($1, 'en', $2) ON CONFLICT (_locale, _parent_id) DO NOTHING;`,
          [createdCustomDept.id, createdCustomDept.name]
        )
      } catch {}
    } else if (data.department && typeof data.department !== 'object') {
      const dId = Number(data.department)
      if (!isNaN(dId) && dId > 0) {
        try {
          const dRes = await query<{ id: number }>(`SELECT id FROM departments WHERE id = $1 LIMIT 1;`, [dId])
          if (dRes?.rows && dRes.rows.length > 0) {
            validDeptId = dId
          }
        } catch {}
      }
    }

    let validSpecId: number | null = createdCustomSpec?.id ? Number(createdCustomSpec.id) : null
    if (createdCustomSpec?.id) {
      try {
        await query(
          `INSERT INTO specialties (id, slug, created_at, updated_at) VALUES ($1, $2, NOW(), NOW()) ON CONFLICT (slug) DO NOTHING;`,
          [createdCustomSpec.id, createdCustomSpec.slug]
        )
        await query(
          `INSERT INTO specialties_locales (_parent_id, _locale, name) VALUES ($1, 'en', $2) ON CONFLICT (_locale, _parent_id) DO NOTHING;`,
          [createdCustomSpec.id, createdCustomSpec.name]
        )
      } catch {}
    } else if (data.specialty && typeof data.specialty !== 'object') {
      const sId = Number(data.specialty)
      if (!isNaN(sId) && sId > 0) {
        try {
          const sRes = await query<{ id: number }>(`SELECT id FROM specialties WHERE id = $1 LIMIT 1;`, [sId])
          if (sRes?.rows && sRes.rows.length > 0) {
            validSpecId = sId
          }
        } catch {}
      }
    }

    const cleanRoomNote = sanitizeText(data.room)
    // Build Payload doctor document
    const doctorData: Record<string, any> = {
      name: cleanName,
      title: 'Dr.',
      slug,
      isActive: data.isActive,
      designation: sanitizeText(data.designation) || 'Consultant',
      pmdc: sanitizeText(data.pmdc),
      imageUrl: await normalizeImageDataUrl(data.imageUrl, 'doctor'),
      appointmentNote: cleanRoomNote || null,
      department: validDeptId,
      specialty: validSpecId,
      opdSchedule: (data.opdSchedule || []).map((row) => ({
        days: row.days,
        startTime: row.startTime?.trim() || null,
        endTime: row.endTime?.trim() || null,
        scheduleNote: row.scheduleNote?.trim() || null,
        scheduleVerified: Boolean(row.scheduleVerified),
        ...(row.location ? { location: row.location.trim() } : cleanRoomNote ? { location: cleanRoomNote } : {}),
        ...(row.department ? { department: row.department.trim() } : {}),
      })),
      _status: 'published',
      verificationMetadata: {
        verificationStatus: 'verified_by_hospital',
        verifiedBy: user?.email || user?.name || staff?.email || staff?.name || 'Hospital Admin',
        lastVerifiedAt: new Date().toISOString(),
      },
    }

    const created: any = await (payload as any).create({
      collection: 'doctors',
      data: doctorData,
      draft: false,
      overrideAccess: true,
      depth: 2,
    })

    // Dual-locale support: ensure localized name is saved in doctors_locales for both English and Urdu
    const cleanNameUrdu = sanitizeText(data.nameUrdu) || cleanName
    try {
      await query(
        `INSERT INTO doctors_locales (_parent_id, _locale, name)
         VALUES ($1, 'ur', $2)
         ON CONFLICT (_locale, _parent_id)
         DO UPDATE SET name = EXCLUDED.name;`,
        [created.id, cleanNameUrdu]
      )
    } catch (locUrErr: any) {
      console.warn('[create-doctor] Urdu name locale update warning:', locUrErr?.message)
    }

    try {
      await query(
        `INSERT INTO doctors_locales (_parent_id, _locale, name)
         VALUES ($1, 'en', $2)
         ON CONFLICT (_locale, _parent_id)
         DO UPDATE SET name = EXCLUDED.name;`,
        [created.id, cleanName]
      )
    } catch (locEnErr: any) {
      console.warn('[create-doctor] English name locale update warning:', locEnErr?.message)
    }

    // Clinic sessions materialization: call syncDoctorOpdScheduleToClinicSessions when opdSchedule is present
    if (Array.isArray(data.opdSchedule) && data.opdSchedule.length > 0) {
      try {
        await syncDoctorOpdScheduleToClinicSessions(created.id)
      } catch (csErr: any) {
        console.warn('[create-doctor] Clinic sessions materialization warning:', csErr?.message)
      }
    }

    // Direct synchronization with website_content_studio_data in payload_kv
    try {
      const kvRes = await query<{ data: any }>(
        `SELECT data FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1;`
      )
      const kvData = kvRes?.rows?.[0]?.data
      if (kvData && Array.isArray(kvData.doctorsList)) {
        const exists = kvData.doctorsList.some((d: any) => String(d.id) === String(created.id) || d.slug === created.slug)
        if (!exists) {
          kvData.doctorsList.push({
            id: created.id,
            name: cleanName,
            nameUrdu: cleanNameUrdu,
            slug: created.slug,
            designation: sanitizeText(data.designation) || 'Consultant',
            pmdc: sanitizeText(data.pmdc) || '',
            isActive: Boolean(data.isActive),
            imageUrl: created.imageUrl || null,
            cardImageUrl: null,
            opdSchedule: data.opdSchedule || [],
            statusTags: [],
          })
          await query(
            `UPDATE payload_kv SET data = $1::jsonb WHERE key = 'website_content_studio_data';`,
            [JSON.stringify(kvData)]
          )
        }
      }
    } catch (kvErr: any) {
      console.warn('[create-doctor] payload_kv sync warning:', kvErr?.message)
    }

    // Cache clearing
    clearCmsMemoryCache()

    // Audit log
    try {
      await payload.create({
        collection: 'audit-events',
        data: {
          action: 'DOCTOR_CREATED',
          collection: 'doctors',
          documentId: String(created.id),
          performedBy: user ? (typeof user.id === 'number' ? user.id : Number(user.id)) : 1,
          metadata: {
            doctorName: cleanName,
            doctorId: created.id,
            performedByEmail: user?.email || staff?.email || 'staff@alkhidmatraazi.com',
            timestamp: new Date().toISOString(),
          },
        },
        overrideAccess: true,
      })
    } catch (auditErr) {
      console.warn('[Audit Log Warning] Could not record create audit event:', auditErr)
    }

    // Cache revalidation
    try {
      revalidatePath('/doctors')
      revalidatePath('/ur/doctors')
      revalidatePath('/doctor-timings')
      revalidatePath('/ur/doctor-timings')
      revalidatePath('/')
      revalidatePath('/ur')
      revalidateTag('doctors')
    } catch (revErr) {
      console.warn('[Revalidation Warning] Cache revalidation error:', revErr)
    }

    const latestCat = loadMasterCatalog()
    const mergedAfterCreate = mergeMasterCatalogIntoLists([], [], latestCat, [])

    return NextResponse.json({
      success: true,
      message: `Dr. ${cleanName} successfully added to hospital roster.`,
      departments: mergedAfterCreate.departments,
      specialties: mergedAfterCreate.specialties,
      locations: mergedAfterCreate.locations,
      doctor: {
        id: created.id,
        name: created.name,
        nameUrdu: created.nameUrdu || '',
        title: created.title || 'Dr.',
        slug: created.slug,
        gender: data.gender || 'male',
        imageUrl: created.imageUrl || (typeof created.photo === 'object' && created.photo?.url ? created.photo.url : null),
        designation: created.designation || '',
        qualifications: sanitizeText(data.qualifications) || '',
        bioEn: sanitizeText(data.bioEn) || '',
        pmdc: created.pmdc || '',
        isActive: Boolean(created.isActive),
        department: createdCustomDept
          ? { id: createdCustomDept.id, name: createdCustomDept.name, slug: createdCustomDept.slug, ...(createdCustomDept.rosterBlock ? { rosterBlock: createdCustomDept.rosterBlock } : {}) }
          : (typeof created.department === 'object' && created.department
              ? { id: created.department.id, name: created.department.name, slug: created.department.slug }
              : null),
        specialty: createdCustomSpec
          ? { id: createdCustomSpec.id, name: createdCustomSpec.name, slug: createdCustomSpec.slug }
          : (typeof created.specialty === 'object' && created.specialty
              ? { id: created.specialty.id, name: created.specialty.name, slug: created.specialty.slug }
              : null),
        opdSchedule: Array.isArray(created.opdSchedule)
          ? created.opdSchedule.map((row: any, idx: number) => ({
              id: row.id,
              days: Array.isArray(row.days) ? row.days : [],
              startTime: row.startTime || '',
              endTime: row.endTime || '',
              scheduleNote: row.scheduleNote || '',
              scheduleVerified: Boolean(row.scheduleVerified),
              ...(data.opdSchedule[idx]?.location ? { location: data.opdSchedule[idx].location } : cleanRoomNote ? { location: cleanRoomNote } : {}),
            }))
          : [],
        appointmentNote: created.appointmentNote || '',
        updatedAt: created.updatedAt,
        createdAt: created.createdAt,
      },
    })
  } catch (err: any) {
    console.error('[API /api/admin/schedule/create-doctor] Error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
