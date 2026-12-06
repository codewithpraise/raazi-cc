import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import fs from 'fs'
import path from 'path'
import { query } from '@/lib/appointments/db'
import { clearCmsMemoryCache, DEFAULT_CAREER_SECTIONS, DEFAULT_NEWS_SECTIONS } from '@/lib/cms'
import { MANAGEMENT_LEADERSHIP } from '@/lib/data/management'
import { DOCTORS_DATA } from '@/lib/data/doctors'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getAuthenticatedStaff } from '@/lib/appointments/staff-auth'

const DRAFT_FILE_PATH = path.join(process.cwd(), 'src', 'lib', 'data', 'studio-content-draft.json')

export const dynamic = 'force-dynamic'

const STUDIO_ALLOWED_ROLES = new Set(['super_admin', 'content_admin', 'editor', 'admin'])

async function requireStudioAuth(req: NextRequest) {
  let role: string | null = null
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })
    if (user && (user as any).isActive !== false) {
      role = (user as any).role || null
    }
  } catch {}

  if (!role) {
    const staff = await getAuthenticatedStaff(req)
    if (staff) {
      role = staff.role
    }
  }

  if (!role) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized: Staff authentication required.' },
      { status: 401 }
    )
  }

  if (!STUDIO_ALLOWED_ROLES.has(role)) {
    return NextResponse.json(
      { success: false, error: 'Forbidden: Your role does not have permission to access Website Content Studio.' },
      { status: 403 }
    )
  }

  return null
}

/**
 * GET /api/admin/content-studio
 * Retrieves the authoritative live configuration by querying PostgreSQL `payload_kv`
 * and synthesizing it with the live PostgreSQL tables (`homepage`, `homepage_locales`, `site_settings`).
 * This ensures the CMS is always 100% synchronized with the live website.
 */
export async function GET(req: NextRequest) {
  try {
    const authError = await requireStudioAuth(req)
    if (authError) return authError

    let studioData: any = {}

    // 1. Primary Source: PostgreSQL payload_kv table
    try {
      const dbRes = await query<{ data: any }>(
        `SELECT data FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1;`
      )
      if (dbRes?.rows?.[0]?.data) {
        studioData = { ...dbRes.rows[0].data }
      }
    } catch (dbErr: any) {
      console.warn('[Content Studio GET] Error querying payload_kv table:', dbErr.message)
    }

    // 2. Overlay live homepage table to guarantee 100% parity with live website
    try {
      const hpRes = await query<any>(
        `SELECT * FROM homepage WHERE id = 1 LIMIT 1;`
      )
      const hp = hpRes?.rows?.[0]
      if (hp) {
        if (hp.banner_active !== undefined) studioData.bannerActive = Boolean(hp.banner_active)
        if (hp.banner_link !== undefined) studioData.bannerLink = hp.banner_link || ''
        if (hp.banner_type) studioData.bannerType = hp.banner_type
        if (hp.hero_video_id) studioData.heroVideoEmbedId = hp.hero_video_id
        if (hp.hero_c_t_a_primary_href) studioData.primaryCtaUrl = hp.hero_c_t_a_primary_href
        if (hp.hero_c_t_a_secondary_href) studioData.secondaryCtaUrl = hp.hero_c_t_a_secondary_href
      }
    } catch (hpErr: any) {
      console.warn('[Content Studio GET] Error querying homepage table:', hpErr.message)
    }

    // 3. Overlay live homepage_locales table (EN and UR text)
    try {
      const locRes = await query<any>(
        `SELECT * FROM homepage_locales WHERE _parent_id = 1;`
      )
      for (const row of locRes?.rows || []) {
        if (row._locale === 'en') {
          if (row.welcome_badge !== undefined && row.welcome_badge !== null) {
            studioData.heroEyebrowEn = row.welcome_badge
          }
          if (row.hero_headline !== undefined && row.hero_headline !== null) {
            studioData.missionHeadlineEn = row.hero_headline
          }
          if (row.hero_subheadline !== undefined && row.hero_subheadline !== null) {
            studioData.visionStatementEn = row.hero_subheadline
          }
          if (row.banner_text !== undefined) {
            studioData.bannerTextEn = row.banner_text || ''
          }
          if (row.hero_c_t_a_primary_label !== undefined && row.hero_c_t_a_primary_label !== null) {
            studioData.primaryCtaLabelEn = row.hero_c_t_a_primary_label
          }
          if (row.hero_c_t_a_secondary_label !== undefined && row.hero_c_t_a_secondary_label !== null) {
            studioData.secondaryCtaLabelEn = row.hero_c_t_a_secondary_label
          }
          if (row.home_services_heading !== undefined && row.home_services_heading !== null) {
            studioData.homeServicesHeadingEn = row.home_services_heading
          }
        } else if (row._locale === 'ur') {
          if (row.welcome_badge !== undefined && row.welcome_badge !== null) {
            studioData.heroEyebrowUr = row.welcome_badge
          }
          if (row.hero_headline !== undefined && row.hero_headline !== null) {
            studioData.missionHeadlineUr = row.hero_headline
          }
          if (row.hero_subheadline !== undefined && row.hero_subheadline !== null) {
            studioData.visionStatementUr = row.hero_subheadline
          }
          if (row.banner_text !== undefined) {
            studioData.bannerTextUr = row.banner_text || ''
          }
          if (row.hero_c_t_a_primary_label !== undefined && row.hero_c_t_a_primary_label !== null) {
            studioData.primaryCtaLabelUr = row.hero_c_t_a_primary_label
          }
          if (row.hero_c_t_a_secondary_label !== undefined && row.hero_c_t_a_secondary_label !== null) {
            studioData.secondaryCtaLabelUr = row.hero_c_t_a_secondary_label
          }
          if (row.home_services_heading !== undefined && row.home_services_heading !== null) {
            studioData.homeServicesHeadingUr = row.home_services_heading
          }
        }
      }
    } catch (locErr: any) {
      console.warn('[Content Studio GET] Error querying homepage_locales table:', locErr.message)
    }

    // 3b. Overlay live doctors images from PostgreSQL doctors table to guarantee 100% sync
    try {
      const docDbRes = await query<any>(
        `SELECT id, slug, image_url, card_image_url FROM doctors WHERE image_url IS NOT NULL OR card_image_url IS NOT NULL;`
      )
      const dbDoctorImages = new Map<string, { image_url: string | null; card_image_url: string | null }>()
      for (const row of docDbRes?.rows || []) {
        if (row.id) dbDoctorImages.set(String(row.id), row)
        if (row.slug) dbDoctorImages.set(String(row.slug).toLowerCase(), row)
      }

      const baseList = Array.isArray(studioData.doctorsList) && studioData.doctorsList.length > 0
        ? studioData.doctorsList
        : DOCTORS_DATA

      studioData.doctorsList = baseList.map((doc: any) => {
        const idStr = String(doc.id || '')
        const slugStr = String(doc.slug || '').toLowerCase()
        const match = dbDoctorImages.get(idStr) || dbDoctorImages.get(slugStr)
        if (match) {
          const liveImg = match.image_url === '__NONE__'
            ? null
            : (match.image_url || doc.imageUrl || doc.photo || null)
          const liveCard = match.card_image_url === '__NONE__'
            ? null
            : (match.card_image_url || doc.cardImageUrl || null)
          return {
            ...doc,
            imageUrl: liveImg,
            photo: liveImg,
            portraitUrl: liveImg,
            cardImageUrl: liveCard,
          }
        }
        return doc
      })
    } catch (docDbErr: any) {
      console.warn('[Content Studio GET] Error querying doctors table:', docDbErr.message)
      if (!studioData.doctorsList) {
        studioData.doctorsList = DOCTORS_DATA
      }
    }

    // 4. Fallback: local json file (for local development before first DB save)
    if (Object.keys(studioData).length === 0 && fs.existsSync(DRAFT_FILE_PATH)) {
      try {
        const fileData = fs.readFileSync(DRAFT_FILE_PATH, 'utf-8')
        studioData = JSON.parse(fileData)
      } catch {}
    }

    if (!studioData.managementLeadership) {
      studioData.managementLeadership = MANAGEMENT_LEADERSHIP
    }
    if (!studioData.careerSections) {
      studioData.careerSections = DEFAULT_CAREER_SECTIONS
    }
    if (!studioData.newsSections) {
      studioData.newsSections = DEFAULT_NEWS_SECTIONS
    }
    if (!studioData.careerContactPhone) {
      studioData.careerContactPhone = '051 4906611'
    }

    return NextResponse.json({ success: true, data: studioData })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to read studio configuration' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/admin/content-studio
 * Persists updated studio configuration into PostgreSQL `payload_kv`,
 * synchronizes PostgreSQL tables (`homepage`, `homepage_locales`, `doctors`),
 * synchronizes Payload CMS globals, and revalidates Next.js ISR caches.
 */
export async function POST(req: NextRequest) {
  try {
    const authError = await requireStudioAuth(req)
    if (authError) return authError

    const body = await req.json()
    let preservedDoctorsList = Array.isArray(body.doctorsList) ? body.doctorsList : undefined

    // Authoritative Schedule Isolation: never let a Content Studio save overwrite live OPD timings,
    // daily status tags, or appointment notes owned by Doctor Schedule Manager.
    if (Array.isArray(preservedDoctorsList) && preservedDoctorsList.length > 0) {
      try {
        const kvRes = await query<{ data: any }>(
          `SELECT data FROM payload_kv WHERE key = 'website_content_studio_data' LIMIT 1;`
        )
        const existingKvDoctors: any[] = Array.isArray(kvRes.rows[0]?.data?.doctorsList)
          ? kvRes.rows[0].data.doctorsList
          : []
        const dbDocsRes = await query<{
          id: number
          slug: string
          opd_schedule: any
          status_tags: any
          appointment_note: string | null
          updated_at: string | null
        }>(`SELECT id, slug, opd_schedule, status_tags, appointment_note, updated_at FROM doctors;`)

        const authById = new Map<string, any>()
        const authBySlug = new Map<string, any>()

        for (const kd of existingKvDoctors) {
          if (!kd || typeof kd !== 'object') continue
          const kid = kd.id !== undefined ? String(kd.id) : ''
          const kslug = typeof kd.slug === 'string' ? kd.slug.toLowerCase().trim() : ''
          if (kid) authById.set(kid, kd)
          if (kslug) {
            authBySlug.set(kslug, kd)
            authBySlug.set(kslug.replace(/^dr-/, ''), kd)
          }
        }
        for (const row of dbDocsRes.rows) {
          const rid = String(row.id)
          const rslug = (row.slug || '').toLowerCase().trim()
          const existing = authById.get(rid) || (rslug ? authBySlug.get(rslug) : undefined)
          const rowTs = row.updated_at ? Date.parse(row.updated_at) : 0
          const extTs = existing?.updatedAt ? Date.parse(existing.updatedAt) : 0
          if (!existing || rowTs >= extTs) {
            const dbRec = {
              ...(existing || {}),
              id: row.id,
              slug: row.slug,
              opdSchedule: Array.isArray(row.opd_schedule) ? row.opd_schedule : (existing?.opdSchedule || []),
              statusTags: Array.isArray(row.status_tags) ? row.status_tags : (existing?.statusTags || []),
              appointmentNote: row.appointment_note ?? existing?.appointmentNote ?? '',
              updatedAt: row.updated_at || existing?.updatedAt,
            }
            authById.set(rid, dbRec)
            if (rslug) {
              authBySlug.set(rslug, dbRec)
              authBySlug.set(rslug.replace(/^dr-/, ''), dbRec)
            }
          }
        }

        preservedDoctorsList = preservedDoctorsList.map((doc: any) => {
          if (!doc || typeof doc !== 'object') return doc
          const did = doc.id !== undefined ? String(doc.id) : ''
          const dslug = typeof doc.slug === 'string' ? doc.slug.toLowerCase().trim() : ''
          const cleanSlug = dslug.replace(/^dr-/, '')
          const auth = authById.get(did) || (dslug ? authBySlug.get(dslug) : undefined) || (cleanSlug ? authBySlug.get(cleanSlug) : undefined)
          if (!auth) return doc
          return {
            ...doc,
            ...(Array.isArray(auth.opdSchedule) ? { opdSchedule: auth.opdSchedule } : {}),
            ...(Array.isArray(auth.statusTags) ? { statusTags: auth.statusTags } : {}),
            ...(auth.statusTagsDate ? { statusTagsDate: auth.statusTagsDate } : {}),
            ...(auth.appointmentNote !== undefined ? { appointmentNote: auth.appointmentNote } : {}),
            ...(auth.updatedAt ? { updatedAt: auth.updatedAt } : {}),
          }
        })
      } catch (schedIsoErr: any) {
        console.warn('[Content Studio API] Schedule isolation fallback warning:', schedIsoErr?.message)
      }
    }

    const payloadData = {
      ...body,
      ...(preservedDoctorsList !== undefined ? { doctorsList: preservedDoctorsList } : {}),
      savedAt: new Date().toISOString(),
    }

    // 1. Primary Persistence: Save complete studio dataset to PostgreSQL `payload_kv`
    await query(
      `INSERT INTO payload_kv (key, data)
       VALUES ('website_content_studio_data', $1::jsonb)
       ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data;`,
      [JSON.stringify(payloadData)]
    )

    // 1b. Direct Synchronize doctor images into PostgreSQL `doctors` table
    if (Array.isArray(body.doctorsList) && body.doctorsList.length > 0) {
      for (const doc of body.doctorsList) {
        const rawImg = doc.imageUrl !== undefined ? doc.imageUrl : (doc.image_url !== undefined ? doc.image_url : (doc.photo !== undefined ? doc.photo : doc.portraitUrl))
        const isExplicitClear = rawImg === '' || rawImg === null || rawImg === '__NONE__'
        const cleanImg = isExplicitClear ? '__NONE__' : (typeof rawImg === 'string' && rawImg.trim() ? rawImg.trim() : null)
        const rawCard = doc.cardImageUrl !== undefined ? doc.cardImageUrl : doc.card_image_url
        const isExplicitCardClear = rawCard === '' || rawCard === null || rawCard === '__NONE__'
        const cleanCard = isExplicitCardClear ? '__NONE__' : (typeof rawCard === 'string' && rawCard.trim() ? rawCard.trim() : null)
        const docId = Number(doc.id)
        const docSlug = typeof doc.slug === 'string' ? doc.slug.trim() : ''
        const targetSlug = docSlug || (typeof doc.id === 'string' && doc.id.startsWith('doc-') ? doc.id.replace(/^doc-/, '') : '')

        if ((Number.isInteger(docId) && docId > 0) || targetSlug) {
          try {
            await query(
              `UPDATE doctors 
               SET image_url = CASE WHEN $5 = true THEN $1 ELSE image_url END, 
                   card_image_url = CASE WHEN $6 = true THEN $2 ELSE card_image_url END 
               WHERE (id = $3 AND $3 > 0) OR (slug = $4 AND $4 != '');`,
              [cleanImg, cleanCard, Number.isInteger(docId) && docId > 0 ? docId : -1, targetSlug, rawImg !== undefined, rawCard !== undefined]
            )
          } catch (docSqlErr: any) {
            console.warn('[Content Studio API] Doctor image DB sync warning:', docSqlErr?.message)
          }
        }
      }
    }

    // 2. Synchronize PostgreSQL `homepage` table directly
    try {
      await query(
        `UPDATE homepage
         SET
           hero_c_t_a_primary_href = COALESCE($1, hero_c_t_a_primary_href),
           hero_c_t_a_secondary_href = COALESCE($2, hero_c_t_a_secondary_href),
           hero_video_id = COALESCE($3, hero_video_id),
           banner_active = $4,
           banner_link = $5,
           banner_type = COALESCE($6, 'info'),
           updated_at = NOW()
         WHERE id = 1;`,
        [
          body.primaryCtaUrl || null,
          body.secondaryCtaUrl || null,
          body.heroVideoEmbedId || null,
          Boolean(body.bannerActive),
          body.bannerLink || null,
          body.bannerType || 'info',
        ]
      )

      // Update English homepage locales
      await query(
        `UPDATE homepage_locales
         SET
           welcome_badge = COALESCE($1, welcome_badge),
           hero_headline = COALESCE($2, hero_headline),
           hero_subheadline = COALESCE($3, hero_subheadline),
           hero_c_t_a_primary_label = COALESCE($4, hero_c_t_a_primary_label),
           hero_c_t_a_secondary_label = COALESCE($5, hero_c_t_a_secondary_label),
           banner_text = $6,
           home_services_heading = COALESCE($7, home_services_heading)
         WHERE _parent_id = 1 AND _locale = 'en';`,
        [
          body.heroEyebrowEn !== undefined ? (body.heroEyebrowEn || null) : null,
          body.missionHeadlineEn !== undefined ? (body.missionHeadlineEn || null) : null,
          body.visionStatementEn !== undefined ? (body.visionStatementEn || null) : null,
          body.primaryCtaLabelEn !== undefined ? (body.primaryCtaLabelEn || null) : null,
          body.secondaryCtaLabelEn !== undefined ? (body.secondaryCtaLabelEn || null) : null,
          body.bannerTextEn || null,
          body.homeServicesHeadingEn !== undefined ? (body.homeServicesHeadingEn || null) : null,
        ]
      )

      // Update Urdu homepage locales if provided
      if (body.missionHeadlineUr !== undefined || body.visionStatementUr !== undefined || body.heroEyebrowUr !== undefined || body.bannerTextUr !== undefined || body.homeServicesHeadingUr !== undefined) {
        await query(
          `UPDATE homepage_locales
           SET
             welcome_badge = COALESCE($1, welcome_badge),
             hero_headline = COALESCE($2, hero_headline),
             hero_subheadline = COALESCE($3, hero_subheadline),
             hero_c_t_a_primary_label = COALESCE($4, hero_c_t_a_primary_label),
             hero_c_t_a_secondary_label = COALESCE($5, hero_c_t_a_secondary_label),
             banner_text = $6,
             home_services_heading = COALESCE($7, home_services_heading)
           WHERE _parent_id = 1 AND _locale = 'ur';`,
          [
            body.heroEyebrowUr || null,
            body.missionHeadlineUr || null,
            body.visionStatementUr || null,
            body.primaryCtaLabelUr || null,
            body.secondaryCtaLabelUr || null,
            body.bannerTextUr || null,
            body.homeServicesHeadingUr || null,
          ]
        )
      }
    } catch (hpSqlErr: any) {
      console.warn('[Content Studio API] Direct SQL update on homepage tables warning:', hpSqlErr.message)
    }

    // 3. Update Payload CMS globals (allows Payload hooks and internal admin UI sync)
    try {
      const payloadClient = await getPayload({ config })
      await payloadClient.updateGlobal({
        slug: 'homepage',
        locale: 'en',
        data: {
          welcomeBadge: body.heroEyebrowEn,
          heroHeadline: body.missionHeadlineEn,
          heroSubheadline: body.visionStatementEn,
          heroCTAPrimary: {
            label: body.primaryCtaLabelEn,
            href: body.primaryCtaUrl,
          },
          heroCTASecondary: {
            label: body.secondaryCtaLabelEn,
            href: body.secondaryCtaUrl,
          },
          heroVideoId: body.heroVideoEmbedId,
          bannerActive: Boolean(body.bannerActive),
          bannerText: body.bannerTextEn || '',
          bannerLink: body.bannerLink || '',
          bannerType: body.bannerType || 'info',
          homeServicesHeading: body.homeServicesHeadingEn,
        },
      })

      if (body.heroEyebrowUr || body.missionHeadlineUr || body.visionStatementUr || body.bannerTextUr) {
        await payloadClient.updateGlobal({
          slug: 'homepage',
          locale: 'ur',
          data: {
            welcomeBadge: body.heroEyebrowUr,
            heroHeadline: body.missionHeadlineUr,
            heroSubheadline: body.visionStatementUr,
            bannerText: body.bannerTextUr || '',
          },
        })
      }
    } catch (payloadErr: any) {
      console.warn('[Content Studio API] Payload Global update warning:', payloadErr.message)
    }

    // 4. Clear in-memory CMS cache immediately
    clearCmsMemoryCache()

    // 5. Trigger on-demand ISR revalidation for Next.js public routes
    try {
      revalidatePath('/', 'layout')
      revalidatePath('/[locale]', 'page')
      revalidatePath('/en')
      revalidatePath('/ur')
      revalidatePath('/about')
      revalidatePath('/doctors')
      revalidatePath('/services')
      revalidatePath('/contact')
      revalidatePath('/donate')
      revalidatePath('/doctor-timings')
      revalidatePath('/gallery')
      revalidatePath('/career')
      revalidatePath('/news')
      revalidatePath('/en/career')
      revalidatePath('/ur/career')
      revalidatePath('/en/news')
      revalidatePath('/ur/news')
      revalidatePath('/[locale]/career', 'page')
      revalidatePath('/[locale]/news', 'page')
      revalidatePath('/management')
      revalidatePath('/en/management')
      revalidatePath('/ur/management')
      revalidatePath('/[locale]/management', 'page')
      revalidateTag('homepage')
      revalidateTag('cms')
      revalidateTag('site-settings')
      revalidateTag('management')
      revalidateTag('doctors')
      revalidateTag('career')
      revalidateTag('news')
    } catch (revErr: any) {
      console.warn('[Content Studio API] Cache revalidation warning:', revErr.message)
    }

    // 6. Backup write to local json draft
    try {
      const dir = path.dirname(DRAFT_FILE_PATH)
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
      fs.writeFileSync(DRAFT_FILE_PATH, JSON.stringify(payloadData, null, 2), 'utf-8')
    } catch {}

    return NextResponse.json({
      success: true,
      message: 'Website configuration synchronized successfully and published live.',
      savedAt: payloadData.savedAt,
    })
  } catch (err: any) {
    console.error('[Content Studio POST] Critical Error:', err)
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to save studio configuration' },
      { status: 500 }
    )
  }
}
