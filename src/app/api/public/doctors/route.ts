import { NextRequest, NextResponse } from 'next/server'
import { getCmsDoctors, getCmsDoctorsFresh, getCmsDoctorBySlug, getCmsDeactivatedDoctorSlugs } from '@/lib/cms'
import { loadMasterCatalog, mergeMasterCatalogIntoLists } from '@/lib/appointments/local-schedule-store'

export const dynamic = 'force-dynamic'

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const slug = searchParams.get('slug')?.trim()
    const departmentSlug = searchParams.get('departmentSlug')?.trim().toLowerCase()

    if (slug) {
      const doctor = await getCmsDoctorBySlug(slug)
      if (!doctor) {
        return NextResponse.json(
          { success: false, error: 'Doctor not found' },
          {
            status: 404,
            headers: {
              'Cache-Control': 'no-cache, no-store, must-revalidate',
              'Access-Control-Allow-Origin': '*',
            },
          }
        )
      }
      return NextResponse.json(
        { success: true, doctor, timestamp: Date.now() },
        {
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Access-Control-Allow-Origin': '*',
          },
        }
      )
    }

    const [doctorsRaw, deactivated] = await Promise.all([
      getCmsDoctorsFresh(),
      getCmsDeactivatedDoctorSlugs(),
    ])

    let doctors = doctorsRaw

    if (departmentSlug) {
      doctors = doctors.filter(
        (d) =>
          d.departmentSlug?.toLowerCase() === departmentSlug ||
          d.department?.toLowerCase() === departmentSlug
      )
    }

    const masterCat = loadMasterCatalog()
    const catalogLists = mergeMasterCatalogIntoLists([], [], masterCat, [])

    return NextResponse.json(
      {
        success: true,
        count: doctors.length,
        doctors,
        departments: catalogLists.departments,
        locations: catalogLists.locations,
        deactivatedSlugs: deactivated.slugs,
        deactivatedIds: deactivated.ids,
        timestamp: Date.now(),
      },
      {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Access-Control-Allow-Origin': '*',
        },
      }
    )
  } catch (error: any) {
    console.error('[API /api/public/doctors] Error:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Access-Control-Allow-Origin': '*',
        },
      }
    )
  }
}

