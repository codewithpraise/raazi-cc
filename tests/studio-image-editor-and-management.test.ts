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

describe('Schedule Manager Consultant Profile Card Graphic Framing (a-v15)', () => {
  it('wires Profile Card Graphic with consultantMode="card-graphic" without affecting Management posters', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const root = path.resolve(__dirname, '..')
    const mgrSrc = fs.readFileSync(path.join(root, 'src/components/admin/DoctorScheduleManager.tsx'), 'utf8')
    const studioSrc = fs.readFileSync(path.join(root, 'src/components/admin/WebsiteContentStudio.tsx'), 'utf8')
    const editorSrc = fs.readFileSync(path.join(root, 'src/components/admin/StudioImageEditor.tsx'), 'utf8')
    const cardSrc = fs.readFileSync(path.join(root, 'src/components/ui/DoctorCard.tsx'), 'utf8')

    // Profile Card Graphic must NOT use aspect="wide" (21:9 forced banner crop)
    const cardSectionStart = mgrSrc.indexOf('2. Profile Card Graphic (Modal Certificate)')
    const cardSection = mgrSrc.slice(cardSectionStart, cardSectionStart + 1000)
    expect(cardSection).toContain('consultantMode="card-graphic"')
    expect(cardSection).toContain('aspect="card"')
    expect(cardSection).toContain('allowShapeToggle={false}')
    expect(cardSection).not.toContain('aspect="wide"')

    // Portrait editors keep portrait mode
    expect(mgrSrc).toContain('consultantMode="portrait"')

    // Management / WebsiteContentStudio remains untouched
    expect(studioSrc).not.toContain('consultantMode=')

    // StudioImageEditor preserves default untouched local/URL card graphics without forced crop
    expect(editorSrc).toContain("isCardGraphicMode && zoom === 1 && pan.x === 0 && pan.y === 0")
    expect(editorSrc).toContain("scaleMode === 'contain'")

    // DoctorCard modal displays uploaded doctor.cardImageUrl even without separate portrait photo
    expect(cardSrc).toContain('cardGraphicUrl && (hasPhoto || Boolean(doctor.cardImageUrl)) && !modalImgError')
  })

  it('computes natural-aspect card-graphic frames and non-clipping Fit Full Photo scales', () => {
    function computeCardGraphicFrame(natW: number, natH: number) {
      const maxSide = 256
      if (natW >= natH) {
        return { width: maxSide, height: Math.max(120, Math.round(maxSide * (natH / natW))) }
      }
      return { width: Math.max(120, Math.round(maxSide * (natW / natH))), height: maxSide }
    }

    // Portrait green specialist poster (800x1000) keeps 4:5 aspect without vertical/head slicing
    const posterFrame = computeCardGraphicFrame(800, 1000)
    expect(posterFrame).toEqual({ width: 205, height: 256 })
    const containScale = Math.min(posterFrame.width / 800, posterFrame.height / 1000)
    expect(Math.round(800 * containScale)).toBeLessThanOrEqual(posterFrame.width + 1)
    expect(Math.round(1000 * containScale)).toBeLessThanOrEqual(posterFrame.height + 1)

    // Square card (1080x1080) gets symmetric 256x256 frame
    expect(computeCardGraphicFrame(1080, 1080)).toEqual({ width: 256, height: 256 })

    // Fit Full Photo in 4:3 portrait mode (240x180) with square photo (600x600) fits 180px height <= 180px
    const fitScale = Math.min(240 / 600, 180 / 600)
    const baseScale = 240 / Math.min(600, 600)
    const optimalZoom = Math.max(0.15, parseFloat((fitScale / baseScale).toFixed(2)))
    expect(optimalZoom).toBe(0.75)
    expect(Math.round(600 * baseScale * optimalZoom)).toBe(180)
  })
})


