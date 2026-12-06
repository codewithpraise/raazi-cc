import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { getCmsStudioData, DEFAULT_CAREER_SECTIONS, DEFAULT_NEWS_SECTIONS } from '@/lib/cms'
import { MANAGEMENT_LEADERSHIP } from '@/lib/data/management'

const DRAFT_FILE_PATH = path.join(process.cwd(), 'src', 'lib', 'data', 'studio-content-draft.json')

export const dynamic = 'force-dynamic'

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0',
  Pragma: 'no-cache',
  'Access-Control-Allow-Origin': '*',
}

/**
 * GET /api/public/content-studio
 * Returns live published Website Content Studio configuration for public pages/sections.
 */
export async function GET() {
  try {
    let studioData: Record<string, any> = {}

    try {
      const dbStudio = await getCmsStudioData()
      if (dbStudio && typeof dbStudio === 'object') {
        studioData = { ...dbStudio }
      }
    } catch {}

    if (Object.keys(studioData).length === 0 && fs.existsSync(DRAFT_FILE_PATH)) {
      try {
        const raw = fs.readFileSync(DRAFT_FILE_PATH, 'utf-8')
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed === 'object') {
          studioData = parsed
        }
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

    return NextResponse.json(
      {
        success: true,
        data: studioData,
        timestamp: Date.now(),
      },
      { headers: NO_STORE_HEADERS }
    )
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load live studio configuration' },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }
}
