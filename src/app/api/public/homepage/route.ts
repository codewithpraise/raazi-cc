import { NextRequest, NextResponse } from 'next/server'
import { getCmsHomepage } from '@/lib/cms'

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
    const locale = (searchParams.get('locale')?.toLowerCase() === 'ur' ? 'ur' : 'en') as 'en' | 'ur'

    const homepage = await getCmsHomepage(locale)

    return NextResponse.json(
      {
        success: true,
        homepage,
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
    console.error('[API /api/public/homepage] Error:', error)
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

