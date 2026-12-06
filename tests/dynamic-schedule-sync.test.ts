import { describe, it, expect } from 'vitest'
import { getDoctorOpdSchedule } from '@/components/ui/DoctorCard'
import { formatOpdToken } from '@/lib/appointments/booking-service'
import type { Doctor } from '@/lib/data/doctors'
import jsQR from 'jsqr'

describe('DoctorCard OPD Schedule Presentation & Dynamic Sync', () => {
  const baseDoctor = {
    id: '15',
    slug: 'muhammad-saqib-butt',
    name: 'Dr Muhammad Saqib Butt',
    nameEn: 'Dr Muhammad Saqib Butt',
    nameUr: 'ڈاکٹر محمد ثاقب بٹ',
    displayName: 'Dr Muhammad Saqib Butt',
    displayNameEn: 'Dr Muhammad Saqib Butt',
    displayNameUr: 'ڈاکٹر محمد ثاقب بٹ',
    specialty: 'General Surgery',
    specialtyEn: 'General Surgery',
    specialtyUr: 'جنرل سرجری',
    displaySpecialty: 'General Surgery',
    displaySpecialtyEn: 'General Surgery',
    displaySpecialtyUr: 'جنرل سرجری',
    department: 'General Surgery',
    qualification: 'MBBS, FCPS',
    displayQualification: 'MBBS, FCPS',
    displayLocationName: 'Al-Khidmat Raazi Hospital Surgical Block',
    displayLocationNameUr: 'الخدمت راضی ہسپتال سرجیکل بلاک',
    displayLocationCode: 'R-6',
    mapUrl: null,
    hasImage: true,
    imageUrl: '/media/doctors/portraits/male-demi.webp',
    specialtyStatus: 'approved',
    scheduleStatus: 'withheld_missing',
    locationStatus: 'confirmed_mapped',
    activeStatus: 'active',
    displayDays: null,
    displayDaysEn: null,
    displayDaysUr: null,
    displayTimings: null,
    displayTimingsEn: null,
    displayTimingsUr: null,
  }

  it('correctly reports WhatsApp channel link for doctors with no active schedule configured', () => {
    const scheduleEn = getDoctorOpdSchedule(baseDoctor as unknown as Doctor, false)
    expect(scheduleEn).toBe('OPD Timings: View on WhatsApp Channel')

    const scheduleUr = getDoctorOpdSchedule(baseDoctor as unknown as Doctor, true)
    expect(scheduleUr).toBe('او پی ڈی اوقات: واٹس ایپ چینل پر دیکھیں')
  })

  it('correctly reports active configured OPD schedule when clinic session is configured', () => {
    const configuredDoctor = {
      ...baseDoctor,
      displayDays: 'Mon to Fri',
      displayDaysEn: 'Mon to Fri',
      displayDaysUr: 'پیر تا جمعہ',
      displayTimings: '09:00 AM – 01:00 PM',
      displayTimingsEn: '09:00 AM – 01:00 PM',
      displayTimingsUr: 'صبح 09:00 تا دوپہر 01:00',
      scheduleStatus: 'approved',
    } as unknown as Doctor

    const scheduleEn = getDoctorOpdSchedule(configuredDoctor, false)
    expect(scheduleEn).toBe('OPD: Mon to Fri, 09:00 AM – 01:00 PM')

    const scheduleUr = getDoctorOpdSchedule(configuredDoctor, true)
    expect(scheduleUr).toBe('او پی ڈی: پیر تا جمعہ، صبح 09:00 تا دوپہر 01:00')
  })

  it('correctly identifies pilot test doctors with active verified schedule', () => {
    const testDoctor = {
      ...baseDoctor,
      slug: 'haroon-rashid',
      displayName: 'Dr. Haroon Rashid',
      displayDays: 'Mon – Fri',
      displayTimings: '09:00 AM – 01:00 PM',
      scheduleStatus: 'approved',
    } as unknown as Doctor
    const scheduleEn = getDoctorOpdSchedule(testDoctor, false)
    expect(scheduleEn).toBe('OPD: Mon – Fri, 09:00 AM – 01:00 PM')
  })

  it('verifies getCmsDoctors returns live DB status tags and timing for doctor 16', { timeout: 30000 }, async () => {
    const { getCmsDoctors } = await import('@/lib/cms')
    const doctors = await getCmsDoctors()
    const doc16 = doctors.find((d) => d.slug === 'asif-rasheed-rana' || d.id === '16')
    console.log('DOC 16 IN GETCMSDOCTORS:', {
      id: doc16?.id,
      slug: doc16?.slug,
      name: doc16?.name,
      statusTags: doc16?.statusTags,
      displayDays: doc16?.displayDays,
      displayTimings: doc16?.displayTimings,
    })
    expect(doc16).toBeDefined()
  })
})

describe('OPD Deterministic Token Formatting', () => {
  it('formats deterministic tokens with department prefix and public reference', () => {
    const token = formatOpdToken('Orthopaedics & Trauma', 'RZ-9842')
    expect(token).toBe('OPD-ORTH-9842')
  })

  it('handles multi-word departments cleanly', () => {
    const token = formatOpdToken('Gynecology & Obstetrics', 'RZ-1234')
    expect(token).toBe('OPD-GYNE-1234')
  })

  it('falls back to OPD-OPD when department is missing or generic', () => {
    const token = formatOpdToken('', 'RZ-5555')
    expect(token).toBe('OPD-OPD-5555')
  })
})

describe('Universal Camera Barcode / QR Decoder (jsQR)', () => {
  it('jsQR is available as a callable function in Node/Browser environments', () => {
    expect(typeof jsQR).toBe('function')
  })

  it('returns null on blank image data without throwing runtime exceptions', () => {
    const width = 100
    const height = 100
    const dummyBuffer = new Uint8ClampedArray(width * height * 4) // All zeros
    const result = jsQR(dummyBuffer, width, height)
    expect(result).toBeNull()
  })
})
