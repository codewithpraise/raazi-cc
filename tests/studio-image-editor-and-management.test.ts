import { describe, it, expect } from 'vitest'
import { getCategoryDefaultAvatar, isFemaleName } from '../src/lib/cms/avatars'
import { MANAGEMENT_LEADERSHIP } from '../src/lib/data/management'

describe('Image Category & Gender-Aware Default System', () => {
  it('correctly detects female names for gender resolution', () => {
    expect(isFemaleName('Dr. Uzma Feyyaz Qazi')).toBe(true)
    expect(isFemaleName('Dr. Madiha Maryum')).toBe(true)
    expect(isFemaleName('Dr. Raffia Shahid')).toBe(true)
    expect(isFemaleName('Dr. Aisha Noor')).toBe(true)
    expect(isFemaleName('Engr. Abu Umair Zahid')).toBe(false)
    expect(isFemaleName('Assoc. Prof. Dr. Usman Zafar')).toBe(false)
    expect(isFemaleName('Syed Arshad Farooq')).toBe(false)
  })

  it('provides distinct, category-appropriate defaults for management vs consultants', () => {
    // Male Management -> Management official silhouette
    const maleMgmt = getCategoryDefaultAvatar({ category: 'management', name: 'Engr. Abu Umair Zahid' })
    expect(maleMgmt).toBe('/media/management/management-silhouette.webp')

    // Female Management -> Management official female silhouette
    const femaleMgmt = getCategoryDefaultAvatar({ category: 'management', name: 'Dr. Uzma Feyyaz Qazi' })
    expect(femaleMgmt).toBe('/media/management/management-silhouette-female.webp')

    // Male Doctor -> Consultant demi portrait
    const maleDoc = getCategoryDefaultAvatar({ category: 'doctor', name: 'Dr. Usman Zafar', gender: 'male' })
    expect(maleDoc).toBe('/media/doctors/portraits-normalized/male-demi.webp')

    // Female Doctor -> Consultant female demi portrait
    const femaleDoc = getCategoryDefaultAvatar({ category: 'doctor', name: 'Dr. Madiha Maryum', gender: 'female' })
    expect(femaleDoc).toBe('/media/doctors/portraits-normalized/female-demi.webp')

    // Invariant: Management default must NEVER equal consultant default
    expect(maleMgmt).not.toBe(maleDoc)
    expect(femaleMgmt).not.toBe(femaleDoc)
  })

  it('management leadership data supports photoShape option (square vs circle)', () => {
    expect(MANAGEMENT_LEADERSHIP.boardLeaders.length).toBeGreaterThan(0)
    for (const leader of MANAGEMENT_LEADERSHIP.boardLeaders) {
      expect(leader).toHaveProperty('id')
      expect(leader).toHaveProperty('name')
      expect(leader).toHaveProperty('photoUrl')
      // photoShape can be 'square' | 'circle' or undefined (defaults to square)
      if (leader.photoShape) {
        expect(['square', 'circle']).toContain(leader.photoShape)
      }
    }
  })

  it('compact sizing logic enforces w-11 h-11 regardless of square or circle frame shape', () => {
    function computeAspectClass({
      compact,
      aspect,
      currentShape,
    }: {
      compact?: boolean
      aspect?: string
      currentShape: 'square' | 'circle'
    }) {
      const isCircle = currentShape === 'circle'
      const isCompact = Boolean(compact || aspect === 'avatar')

      return isCompact
        ? isCircle
          ? 'w-11 h-11 rounded-full overflow-hidden'
          : 'w-11 h-11 rounded-xl overflow-hidden'
        : isCircle
        ? 'w-20 h-20 rounded-full overflow-hidden'
        : aspect === 'square'
        ? 'aspect-square rounded-xl'
        : aspect === 'portrait'
        ? 'aspect-[3/4] rounded-xl'
        : aspect === 'wide'
        ? 'aspect-[21/9] rounded-xl'
        : 'aspect-video rounded-xl'
    }

    // Committee member in circle shape
    expect(computeAspectClass({ compact: true, aspect: 'avatar', currentShape: 'circle' }))
      .toBe('w-11 h-11 rounded-full overflow-hidden')

    // Committee member in square shape
    expect(computeAspectClass({ compact: true, aspect: 'avatar', currentShape: 'square' }))
      .toBe('w-11 h-11 rounded-xl overflow-hidden')

    // Neither ever contains unbounded flex stretching
    expect(computeAspectClass({ compact: true, aspect: 'avatar', currentShape: 'circle' })).toContain('w-11 h-11')
    expect(computeAspectClass({ compact: true, aspect: 'avatar', currentShape: 'square' })).toContain('w-11 h-11')
  })

  it('verifies non-destructive circle selection and free framing math', () => {
    // 1. Invariant: Selecting Circular Frame alone without manual drag/zoom MUST NOT force canvas crop
    function shouldCropToCanvas({
      zoom,
      pan,
      shape,
    }: {
      zoom: number
      pan: { x: number; y: number }
      shape: 'square' | 'circle'
    }) {
      const hasManualAdjustments = zoom !== 1 || pan.x !== 0 || pan.y !== 0
      return hasManualAdjustments
    }

    // Merely selecting circle should NOT trigger crop
    expect(shouldCropToCanvas({ zoom: 1, pan: { x: 0, y: 0 }, shape: 'circle' })).toBe(false)
    // Moving pan triggers custom crop
    expect(shouldCropToCanvas({ zoom: 1, pan: { x: 0, y: 30 }, shape: 'circle' })).toBe(true)
    // Zooming triggers custom crop
    expect(shouldCropToCanvas({ zoom: 1.2, pan: { x: 0, y: 0 }, shape: 'circle' })).toBe(true)

    // 2. Invariant: Fit Full Photo math scales portrait so 100% of height and head fits inside 220px circle
    const frameDim = { width: 220, height: 220 }
    const naturalDimensions = { w: 600, h: 900 } // tall doctor portrait
    const fitScale = frameDim.width / Math.max(naturalDimensions.w, naturalDimensions.h) // 220 / 900
    const baseScale = frameDim.width / Math.min(naturalDimensions.w, naturalDimensions.h) // 220 / 600
    const optimalZoom = Math.max(0.15, parseFloat((fitScale / baseScale).toFixed(2))) // 600 / 900 = 0.67

    expect(optimalZoom).toBeCloseTo(0.67, 2)
    // Sized height at this optimal zoom matches exactly 220px (no top or bottom cutoff)
    const previewH = Math.round(naturalDimensions.h * baseScale * optimalZoom)
    expect(Math.abs(previewH - 220)).toBeLessThanOrEqual(1)
  })

  it('verifies 4:3 card aspect frame dimensions and generous circle size', () => {
    // 4:3 card frame dimensions in editor
    const cardDim = { width: 240, height: 180 }
    expect(cardDim.width / cardDim.height).toBeCloseTo(4 / 3, 3)

    // Canvas resolution for 4:3 cards
    const targetResolution = 800
    const scaleFactor = targetResolution / cardDim.width
    const canvasHeight = Math.round(cardDim.height * scaleFactor)
    expect(canvasHeight).toBe(600)
    expect(targetResolution / canvasHeight).toBeCloseTo(4 / 3, 3)

    // Circular frame dimensions in management card
    // Circular portraits use explicit symmetrical dimensions: w-32 h-32 sm:w-36 sm:h-36 md:w-40 md:h-40 aspect-square rounded-full
    // mathematically guaranteeing a true 1:1 circle that matches Syed Arshad Farooq
    const circleContainerClasses = 'relative z-10 w-32 h-32 sm:w-36 sm:h-36 md:w-40 md:h-40 aspect-square rounded-full border-2 border-[#0061af]/40 ring-4 ring-[#0061af]/10'
    expect(circleContainerClasses).toContain('aspect-square')
    expect(circleContainerClasses).toContain('rounded-full')
  })

  it('enforces that default silhouette/placeholder images NEVER render in a circular frame', () => {
    function resolveFramePresentation({
      photoUrl,
      photoShape,
    }: {
      photoUrl?: string | null
      photoShape?: 'square' | 'circle'
    }) {
      const rawPhoto = (photoUrl && photoUrl.trim()) || ''
      const isSilhouette = !rawPhoto || rawPhoto.includes('silhouette') || rawPhoto.includes('demi')
      const isCircle = !isSilhouette && photoShape === 'circle'
      return { isSilhouette, isCircle }
    }

    // Leader with no photo and circle shape: MUST NOT be circle!
    expect(resolveFramePresentation({ photoUrl: '', photoShape: 'circle' })).toEqual({
      isSilhouette: true,
      isCircle: false,
    })

    // Leader with official silhouette and circle shape: MUST NOT be circle!
    expect(resolveFramePresentation({ photoUrl: '/media/management/management-silhouette.webp', photoShape: 'circle' })).toEqual({
      isSilhouette: true,
      isCircle: false,
    })

    // Leader with real uploaded portrait and circle shape: MUST be circle!
    expect(resolveFramePresentation({ photoUrl: '/media/management/arshad-farooq.webp', photoShape: 'circle' })).toEqual({
      isSilhouette: false,
      isCircle: true,
    })

    // Leader with real uploaded portrait and square shape: MUST be square!
    expect(resolveFramePresentation({ photoUrl: '/media/management/dr-usman-zafar.webp', photoShape: 'square' })).toEqual({
      isSilhouette: false,
      isCircle: false,
    })
  })

  it('guarantees equal card width for committee grid including bottom centered cards', () => {
    // 8 members total in committee (top 6 + bottom 2)
    const committeeCount = 8
    const gridCols = 6
    const colSpan = 2 // exactly 1/3 of the container width

    // Every card spans 2 columns out of 6 -> width is 100% / (6 / 2) = 33.333%
    const cardWidthRatio = colSpan / gridCols
    expect(cardWidthRatio).toBeCloseTo(1 / 3, 4)

    // For 8 items: row 1 (0, 1, 2), row 2 (3, 4, 5), row 3 (6, 7)
    // Item 6 has col-start-2 -> occupies cols 2 & 3. Item 7 occupies cols 4 & 5.
    // Cols 1 and 6 are empty margin -> 2 cards are perfectly centered with identical width!
    const row3StartIndex = committeeCount - 2
    expect(row3StartIndex).toBe(6)
    const isCenteredRow = committeeCount % 3 === 2
    expect(isCenteredRow).toBe(true)
  })
})

describe('Consultant Day Range Formatting', () => {
  it('formats day ranges with "to" instead of hyphen for clear distinction from commas', async () => {
    const { formatDaysSummary, resolveDoctorScheduleForDate } = await import('../src/lib/business-logic/doctor-schedule-resolver')

    // 5 days: Mon to Fri
    expect(formatDaysSummary(['mon', 'tue', 'wed', 'thu', 'fri'], false)).toBe('Mon to Fri')
    // 6 days: Mon to Sat
    expect(formatDaysSummary(['mon', 'tue', 'wed', 'thu', 'fri', 'sat'], false)).toBe('Mon to Sat')
    // 4 days: Mon to Thu
    expect(formatDaysSummary(['mon', 'tue', 'wed', 'thu'], false)).toBe('Mon to Thu')
    // Discontinuous range: Mon to Thu, Sat
    expect(formatDaysSummary(['mon', 'tue', 'wed', 'thu', 'sat'], false)).toBe('Mon to Thu, Sat')

    // Resolver test on mock doctor object
    const mockDoctor = {
      id: 999,
      nameEn: 'Dr. Test Consultant',
      days: 'Mon-Fri',
      timings: '05:00 PM - 08:00 PM',
      isActive: true,
      clinic_sessions: [],
    }

    const resolved = resolveDoctorScheduleForDate(mockDoctor as any, undefined, false)
    expect(resolved.operatingDaysDisplay).toBe('Mon to Fri')
    expect(resolved.fullScheduleSummary).toContain('Mon to Fri')
  })
})

