import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import {
  normalizeClinicalStatus,
  getCanonicalStatusRowValues,
  normalizeLocationCode,
  extractVisibleSlotLabel,
  abbreviateClinicalLabel,
  formatSingleLineLabeledSlot,
  doesRowMatchDepartmentScope,
  parseAndMergeLlmOrBackupJson,
  reconcileBackupBundlePayload,
  type ScopedJsonMergeDoctorLike,
} from '@/lib/business-logic/schedule-status-and-labels'
import { resolveDoctorScheduleForDate } from '@/lib/business-logic/doctor-schedule-resolver'
import { extractDoctorTimingSlots } from '@/components/ui/DoctorCard'
import {
  resolveRosterDoctorTiming,
  resolveRosterDoctorDaysSummary,
} from '@/components/admin/DailyRosterPdfModal'
import { mergeLiveApiDoctor } from '@/lib/business-logic/live-doctor-merge'
import { hasDoctorCardImage } from '@/lib/data/doctor-card-map'
import type { Doctor } from '@/lib/data/doctors'

const ROOT = path.resolve(__dirname, '..')

describe('Slot Labels, Single-Line Abbreviations, Per-Day Locations, OT Status & Scoped JSON Import', () => {
  it('preserves explicit slot labels on public cards and smart-abbreviates long department names for 1-line display', () => {
    const doc = {
      id: '107',
      slug: 'dr-hidayat-ullah',
      name: 'Dr Hidayat Ullah',
      opdSchedule: [
        {
          id: 's1',
          days: ['thu'],
          startTime: '08:00 AM',
          endTime: '10:00 AM',
          scheduleNote: 'Orthopaedics & Trauma Surgery',
          scheduleVerified: true,
          location: 'R-6',
        },
        {
          id: 's2',
          days: ['thu'],
          startTime: '11:00 AM',
          endTime: '01:00 PM',
          scheduleNote: 'Clubfoot',
          scheduleVerified: true,
          location: 'R-10',
        },
      ],
    } as unknown as Doctor

    const thursdayPkt = new Date('2026-11-26T07:00:00Z') // Thu 12:00 PKT
    const resolved = resolveDoctorScheduleForDate(doc, thursdayPkt, false)

    expect(resolved.hasScheduleToday).toBe(true)
    expect(resolved.todayLocationCode).toBe('R-6 / R-10')
    expect(resolved.todaySlotItems).toHaveLength(2)

    // Slot 1: long full department label is preserved cleanly on todaySlotItems and smart-abbreviated for 1-line card rendering
    expect(resolved.todaySlotItems?.[0]?.label).toBe('Orthopaedics & Trauma Surgery')
    expect(resolved.todaySlotItems?.[0]?.shortLabel).toBe('Ortho')
    expect(resolved.todaySlotItems?.[0]?.displayText).toBe('Ortho: 08:00 AM – 10:00 AM')
    expect(resolved.todaySlotItems?.[0]?.location).toBe('R-6')

    // Slot 2: short label ("Clubfoot" <= 13 chars) stays FULL verbatim, never unnecessarily abbreviated
    expect(resolved.todaySlotItems?.[1]?.label).toBe('Clubfoot')
    expect(resolved.todaySlotItems?.[1]?.shortLabel).toBe('Clubfoot')
    expect(resolved.todaySlotItems?.[1]?.displayText).toBe('Clubfoot: 11:00 AM – 01:00 PM')
    expect(resolved.todaySlotItems?.[1]?.location).toBe('R-10')

    // DoctorCard timing extraction preserves explicit labels instead of stripping everything before first time digit!
    const extracted = extractDoctorTimingSlots(resolved, false, true)
    expect(extracted).toEqual([
      'Orthopaedics & Trauma Surgery: 08:00 AM – 10:00 AM',
      'Clubfoot: 11:00 AM – 01:00 PM',
    ])

    // Short custom label on a single-slot day is ALSO shown cleanly
    const singleExplicitDoc = {
      id: '999',
      slug: 'single-labeled',
      name: 'Dr Test Single',
      opdSchedule: [
        {
          days: ['mon'],
          startTime: '04:00 PM',
          endTime: '07:00 PM',
          scheduleNote: 'Clubfoot',
          scheduleVerified: true,
          location: 'R-10',
        },
      ],
    } as unknown as Doctor
    const monPkt = new Date('2026-11-30T07:00:00Z') // Mon 12:00 PKT
    const singleResolved = resolveDoctorScheduleForDate(singleExplicitDoc, monPkt, false)
    expect(singleResolved.todaySlotItems?.[0]?.displayText).toBe('Clubfoot: 04:00 PM – 07:00 PM')
    expect(extractDoctorTimingSlots(singleResolved, false, true)).toEqual(['Clubfoot: 04:00 PM – 07:00 PM'])
  })

  it('abbreviates long hospital departments accurately while preserving short labels verbatim', () => {
    expect(abbreviateClinicalLabel('Clubfoot', 13)).toEqual({
      fullLabel: 'Clubfoot',
      shortLabel: 'Clubfoot',
      wasAbbreviated: false,
    })
    expect(abbreviateClinicalLabel('Cardiology', 13).wasAbbreviated).toBe(false)
    expect(abbreviateClinicalLabel('Ortho', 13).wasAbbreviated).toBe(false)

    expect(abbreviateClinicalLabel('Obstetrics & Gynaecology (Maternity Complex)', 13).shortLabel).toBe('Gynae & Obs')
    expect(abbreviateClinicalLabel('Anaesthesiology & Pain Medicine', 13).shortLabel).toBe('Anesth/Pain')
    expect(abbreviateClinicalLabel('Pediatrics & Neonatal Intensive Care (NICU)', 13).shortLabel).toBe('Paeds/NICU')
    expect(abbreviateClinicalLabel('Gastroenterology & Hepatology', 13).shortLabel).toBe('Gastro')

    const line = formatSingleLineLabeledSlot('Orthopaedics & Trauma Surgery', '08:00 AM – 10:00 AM', 13)
    expect(line.displayText).toBe('Ortho: 08:00 AM – 10:00 AM')
    expect(line.fullText).toBe('Orthopaedics & Trauma Surgery: 08:00 AM – 10:00 AM')
  })

  it('resolves different per-day rooms/locations accurately across Mon vs Tue', () => {
    const multiRoomDoc = {
      id: '93',
      slug: 'umaira-asim',
      name: 'Umaira Asim',
      displayLocationCode: 'R-5 / R-9',
      opdSchedule: [
        {
          id: 'mon_r5',
          days: ['mon'],
          startTime: '09:00 AM',
          endTime: '01:00 PM',
          scheduleNote: 'Nutrition',
          location: 'R-5',
        },
        {
          id: 'tue_r2',
          days: ['tue'],
          startTime: '09:00 AM',
          endTime: '01:00 PM',
          scheduleNote: 'Nutrition',
          location: 'R-2',
        },
      ],
    } as unknown as Doctor

    const monPkt = new Date('2026-11-30T07:00:00Z') // Monday
    const tuePkt = new Date('2026-12-01T07:00:00Z') // Tuesday
    const monResolved = resolveDoctorScheduleForDate(multiRoomDoc, monPkt, false)
    const tueResolved = resolveDoctorScheduleForDate(multiRoomDoc, tuePkt, false)

    expect(monResolved.todayLocationCode).toBe('R-5')
    expect(tueResolved.todayLocationCode).toBe('R-2')
    expect(normalizeLocationCode('room 5')).toBe('R-5')
    expect(normalizeLocationCode('r2')).toBe('R-2')
  })

  it('strictly preserves OT Day across all synonyms and never degrades OT Day to Off Today', () => {
    const otInputs = ['OT Day', 'ot_day', 'OT', '(O.T)', 'o.t.', 'OT_ONLY', 'Operation Theater', 'Operation Theatre', 'Surgery Day']
    for (const raw of otInputs) {
      expect(normalizeClinicalStatus(raw, '')).toBe('ot_day')
      expect(normalizeClinicalStatus('', raw)).toBe('ot_day')
    }

    expect(normalizeClinicalStatus('Off Today', '')).toBe('on_leave')
    expect(normalizeClinicalStatus('on_leave', '')).toBe('on_leave')
    expect(normalizeClinicalStatus('OFF', '')).toBe('on_leave')
    expect(normalizeClinicalStatus('Revised Off', '')).toBe('revised_of')
    expect(normalizeClinicalStatus('Not Confirmed Yet', '')).toBe('not_confirmed')
    expect(normalizeClinicalStatus('Call Before Visit', '')).toBe('call_before_visit')
    expect(normalizeClinicalStatus('By Appointment Only', '')).toBe('by_appointment')

    expect(getCanonicalStatusRowValues('ot_day')).toEqual({
      startTime: 'OT Day',
      endTime: '',
      scheduleNote: 'ot_day',
    })

    // Resolver guarantees OT Day never returns off/on_leave even when passed as 'OT' or '(O.T)'
    const otDoc = {
      id: '55',
      slug: 'test-surgeon',
      name: 'Dr Test Surgeon',
      opdSchedule: [{ days: ['sat'], startTime: '(O.T)', endTime: '', scheduleNote: 'OT', location: 'R-6' }],
    } as unknown as Doctor
    const satPkt = new Date('2026-11-28T07:00:00Z')
    const satResolved = resolveDoctorScheduleForDate(otDoc, satPkt, false)
    expect(satResolved.statusType).toBe('ot_day')
    expect(satResolved.todayTimingDisplay).toBe('Operation Theater (OT) Day')
    expect(satResolved.todayLocationCode).toBe('R-6')
  })

  it('scopes JSON updates strictly to target department on multi-dept doctors without overwriting other departments', () => {
    const currentDoctors: ScopedJsonMergeDoctorLike[] = [
      {
        id: 107,
        name: 'Dr Hidayat Ullah',
        slug: 'dr-hidayat-ullah',
        department: { id: 20, name: 'Orthopaedics & Trauma Surgery', slug: 'orthopaedics' },
        specialty: { id: 28, name: 'Orthopedics & Clubfoot', slug: 'orthopedics-clubfoot' },
        appointmentNote: 'R-6',
        opdSchedule: [
          {
            id: 'ortho_mwf',
            days: ['mon', 'tue', 'wed', 'fri'],
            startTime: '08:00 AM',
            endTime: '10:00 AM',
            scheduleNote: 'Ortho',
            scheduleVerified: true,
            location: 'R-6',
          },
          {
            id: 'ortho_thu_morn',
            days: ['thu'],
            startTime: '08:00 AM',
            endTime: '10:00 AM',
            scheduleNote: 'Ortho',
            scheduleVerified: true,
            location: 'R-6',
          },
          {
            id: 'clubfoot_thu_old',
            days: ['thu'],
            startTime: '11:00 AM',
            endTime: '01:00 PM',
            scheduleNote: 'Clubfoot',
            scheduleVerified: true,
            location: 'R-10',
          },
          {
            id: 'ortho_thu_eve',
            days: ['thu'],
            startTime: '08:00 PM',
            endTime: '10:00 PM',
            scheduleNote: 'Ortho Evening',
            scheduleVerified: true,
            location: 'R-6',
          },
        ],
      },
    ]

    const llmJson = {
      scopeDepartment: 'Clubfoot',
      updates: [
        {
          name: 'Dr Hidayat Ullah',
          department: 'Clubfoot',
          days: {
            thu: { start: '11:30 AM', end: '02:00 PM', location: 'R-10' },
            sat: { status: 'OT Day', location: 'R-6' },
          },
        },
      ],
    }

    const merged = parseAndMergeLlmOrBackupJson(currentDoctors, llmJson, new Date('2026-11-30T07:00:00Z'))
    expect(merged.mode).toBe('scoped_merge')
    expect(merged.touchedDoctorIds).toEqual([107])
    expect(merged.changes[0]?.scopedDepartment).toBe('Clubfoot')
    expect(merged.changes[0]?.preservedOtherDeptSlots).toBe(3)
    expect(merged.changes[0]?.otDaysAssigned).toBe(1)
    expect(merged.changes[0]?.offDaysAssigned).toBe(0)

    const updatedHidayat = merged.updatedDoctors[0]!
    // Ortho slots MUST remain intact!
    expect(updatedHidayat.opdSchedule.some((r) => r.scheduleNote === 'Ortho' && r.days.includes('mon') && r.startTime === '08:00 AM')).toBe(true)
    expect(updatedHidayat.opdSchedule.some((r) => r.scheduleNote === 'Ortho' && r.days.includes('thu') && r.startTime === '08:00 AM')).toBe(true)
    expect(updatedHidayat.opdSchedule.some((r) => r.scheduleNote === 'Ortho Evening' && r.days.includes('thu') && r.startTime === '08:00 PM')).toBe(true)
    // Clubfoot on Thu updated to 11:30 AM - 02:00 PM in R-10!
    expect(updatedHidayat.opdSchedule.some((r) => r.scheduleNote === 'Clubfoot' && r.days.includes('thu') && r.startTime === '11:30 AM' && r.location === 'R-10')).toBe(true)
    // Saturday OT Day set strictly as ot_day (NEVER on_leave!) with R-6 location!
    expect(updatedHidayat.opdSchedule.some((r) => r.days.includes('sat') && r.scheduleNote === 'ot_day' && r.startTime === 'OT Day' && r.location === 'R-6')).toBe(true)

    // Verify PDF section scoping helper matches Clubfoot vs Ortho cleanly
    expect(doesRowMatchDepartmentScope({ scheduleNote: 'Clubfoot' }, 'CLUB-FOOT')).toBe(true)
    expect(doesRowMatchDepartmentScope({ scheduleNote: 'Ortho' }, 'CLUB-FOOT')).toBe(false)
    expect(doesRowMatchDepartmentScope({ scheduleNote: 'Ortho' }, 'ORTHOPEDIC SURGEON')).toBe(true)
    expect(doesRowMatchDepartmentScope({ scheduleNote: 'Clubfoot' }, 'ORTHOPEDIC SURGEON')).toBe(false)
  })

  it('reconciles snapshot.doctors edits and OT Day synonyms inside downloaded Raazi backup JSON bundles', () => {
    const editedBackupBundle = {
      overrides: {
        '107': {
          id: 107,
          slug: 'dr-hidayat-ullah',
          opdSchedule: [{ days: ['sat'], startTime: 'Off Today', endTime: '', scheduleNote: 'on_leave' }],
        },
      },
      snapshot: {
        doctors: [
          {
            id: 107,
            slug: 'dr-hidayat-ullah',
            opdSchedule: [{ days: ['sat'], startTime: 'OT', endTime: '', scheduleNote: 'Operation Theater', location: 'R-6' }],
            statusTags: ['OT Day'],
          },
        ],
      },
    }

    const reconciled = reconcileBackupBundlePayload(editedBackupBundle) as any
    expect(reconciled.overrides['107'].opdSchedule[0]).toEqual({
      id: undefined,
      days: ['sat'],
      startTime: 'OT Day',
      endTime: '',
      scheduleNote: 'ot_day',
      scheduleVerified: true,
      location: 'R-6',
    })
    expect(reconciled.overrides['107'].statusTags).toEqual(['ot_day'])
  })

  it('verifies UI & PHP wiring for single-line card labels, per-day location picker, and OT Day parity', () => {
    const cardSrc = fs.readFileSync(path.join(ROOT, 'src/components/ui/DoctorCard.tsx'), 'utf-8')
    expect(cardSrc).toContain('abbreviateClinicalLabel')
    expect(cardSrc).toContain('todayLocationCode')
    expect(cardSrc).toContain('whitespace-nowrap truncate block min-w-0')

    const mgrSrc = fs.readFileSync(path.join(ROOT, 'src/components/admin/DoctorScheduleManager.tsx'), 'utf-8')
    expect(mgrSrc).toContain('TactileRoomBar')
    expect(mgrSrc).toContain('ClinicalTimeField')
    expect(mgrSrc).toContain('DepartmentLabelCombobox')
    expect(mgrSrc).toContain('Clinic Room / Location for ${dayLabel}')
    expect(mgrSrc).toContain('Slot Label / Department')
    expect(mgrSrc).toContain('Save & Publish')
    expect(mgrSrc).toContain('commitDoctorsBatchToServer')
    expect(mgrSrc).not.toContain('Copy LLM Prompt')
    expect(mgrSrc).toContain('parseAndMergeLlmOrBackupJson')

    // Timed shift slots labeled "OT" retain their timing instead of being wiped into OT Day
    expect(normalizeClinicalStatus('09:00 AM', 'OT')).toBeNull()

    const batchSaveSrc = fs.readFileSync(path.join(ROOT, 'src/app/api/admin/schedule/batch-save/route.ts'), 'utf-8')
    expect(batchSaveSrc).toContain('location: z.string().optional().nullable()')

    const pdfSrc = fs.readFileSync(path.join(ROOT, 'src/components/admin/DailyRosterPdfModal.tsx'), 'utf-8')
    expect(pdfSrc).toContain('resolveTimingForDay(doc, dept.name)')
    expect(pdfSrc).toContain('resolveDaySectionLocation(liveDoc, dept.name')

    const phpSrc = fs.readFileSync(path.join(ROOT, 'public/api/proxy.php'), 'utf-8')
    expect(phpSrc).toContain('normalizeOpdRowPhp')
    expect(phpSrc).toContain('normalizeStatusTagsListPhp')
    expect(phpSrc).toContain('if (in_array(\'ot_day\', $activeTags, true))')
    expect(extractVisibleSlotLabel('MEDICAL SPECIALIST (R-1)', ['MEDICAL SPECIALIST (R-1)'])).toBe('')
  })

  it('a-v12: prints OT Day (never OFF) and all special statuses accurately in Daily Roster PDF', () => {
    const sulemanLive: any = {
      id: 51,
      slug: 'dr-m-suleman-mushtaq',
      name: 'Dr M. Suleman Mushtaq',
      appointmentNote: 'R-6',
      statusTags: [],
      isActive: true,
      opdSchedule: [
        {
          id: 'mon-fri',
          days: ['mon', 'tue', 'thu', 'fri'],
          startTime: '09:00 AM',
          endTime: '02:00 PM',
          scheduleNote: 'G.SURGEON MALE (R-6)',
          scheduleVerified: true,
          location: 'R-6',
        },
        {
          id: 'sat-ot',
          days: ['sat'],
          startTime: 'OT Day',
          endTime: 'OT Day',
          scheduleNote: 'ot_day',
          scheduleVerified: true,
          location: 'R-6',
        },
      ],
    }

    const templateRow = {
      id: 51,
      slug: 'dr-m-suleman-mushtaq',
      name: 'DR M.SULEMAN MUSHTAQ',
      days: 'only mon,tue,thu,fri',
      loc: 'R-6',
    }

    // Even when weekday rows carry department scope notes, Saturday OT Day must NOT be wiped to OFF
    expect(resolveRosterDoctorTiming(sulemanLive, templateRow, 'sat', 'G.SURGEON MALE')).toBe('OT Day')
    expect(resolveRosterDoctorDaysSummary(sulemanLive, templateRow, 'G.SURGEON MALE')).toBe('Mon, Tue, Thu, Fri')

    const mkStatusDoc = (startTime: string, note: string): any => ({
      id: 999,
      slug: 'status-test',
      name: 'Status Test Doc',
      appointmentNote: 'R-6',
      statusTags: [],
      isActive: true,
      opdSchedule: [
        { id: 'weekday', days: ['mon'], startTime: '09:00 AM', endTime: '01:00 PM', scheduleNote: 'G.SURGEON MALE (R-6)', scheduleVerified: true, location: 'R-6' },
        { id: 'sat-status', days: ['sat'], startTime, endTime: '', scheduleNote: note, scheduleVerified: true, location: 'R-6' },
      ],
    })

    const genericTpl = { id: 999, slug: 'status-test', name: 'Status Test Doc', loc: 'R-6' }
    expect(resolveRosterDoctorTiming(mkStatusDoc('Call Before Visit', 'call_before_visit'), genericTpl, 'sat', 'G.SURGEON MALE')).toBe('call before visit')
    expect(resolveRosterDoctorTiming(mkStatusDoc('Off Today', 'on_leave'), genericTpl, 'sat', 'G.SURGEON MALE')).toBe('OFF')
    expect(resolveRosterDoctorTiming(mkStatusDoc('Revised Off', 'revised_of'), genericTpl, 'sat', 'G.SURGEON MALE')).toBe('Revised Off')
    expect(resolveRosterDoctorTiming(mkStatusDoc('Not Confirmed', 'not_confirmed'), genericTpl, 'sat', 'G.SURGEON MALE')).toBe('Not Confirmed')
    expect(resolveRosterDoctorTiming(mkStatusDoc('By Appointment', 'by_appointment'), genericTpl, 'sat', 'G.SURGEON MALE')).toBe('By Appt')
  })

  it('a-v11: isolates multi-location split rows (Dr Umaira Asim R-5 vs R-9) so Wednesday R-5 shift never doubles onto R-9 row', () => {
    const umairaLive: any = {
      id: 93,
      slug: 'dr-umaira-asim',
      name: 'Dr Umaira Asim',
      appointmentNote: 'R-5',
      statusTags: [],
      isActive: true,
      opdSchedule: [
        {
          id: 'r5-shift',
          days: ['mon', 'wed', 'sat'],
          startTime: '11:30 AM',
          endTime: '01:30 PM',
          scheduleNote: 'DIETICIAN (R-5)',
          scheduleVerified: true,
          location: 'R-5',
        },
        {
          id: 'r9-shift',
          days: ['tue', 'thu', 'fri'],
          startTime: '11:00 AM',
          endTime: '01:00 PM',
          scheduleNote: 'DIETICIAN (R-9)',
          scheduleVerified: true,
          location: 'R-9',
        },
      ],
    }

    const r5Row = { id: 93, slug: 'dr-umaira-asim', name: 'DR UMAIRA ASIM', days: 'mon,wed,sat', loc: 'R-5' }
    const r9Row = { id: 93, slug: 'dr-umaira-asim', name: 'DR UMAIRA ASIM', days: 'tue,thu,fri', loc: 'R-9' }

    // Wednesday shift is at R-5 -> shows ONLY on R-5 row; R-9 row stays OFF
    const wedR5 = resolveRosterDoctorTiming(umairaLive, r5Row, 'wed', 'DIETICIAN')
    const wedR9 = resolveRosterDoctorTiming(umairaLive, r9Row, 'wed', 'DIETICIAN')
    expect(wedR5).not.toBe('OFF')
    expect(wedR5).toContain('11:30')
    expect(wedR5).toContain('1:30')
    expect(wedR9).toBe('OFF')

    // Tuesday shift is at R-9 -> shows ONLY on R-9 row; R-5 row stays OFF
    const tueR5 = resolveRosterDoctorTiming(umairaLive, r5Row, 'tue', 'DIETICIAN')
    const tueR9 = resolveRosterDoctorTiming(umairaLive, r9Row, 'tue', 'DIETICIAN')
    expect(tueR5).toBe('OFF')
    expect(tueR9).not.toBe('OFF')
    expect(tueR9).toContain('11')
    expect(tueR9).toContain('1')

    // Days summary in parentheses stays isolated per location row
    expect(resolveRosterDoctorDaysSummary(umairaLive, r5Row, 'DIETICIAN')).toBe('Mon, Wed, Sat')
    expect(resolveRosterDoctorDaysSummary(umairaLive, r9Row, 'DIETICIAN')).toBe('Tue, Thu, Fri')
  })

  it('a-v13: reflects cleared doctor photo and profile card deletion (Dr Shafaq Salim) cleanly without falling back to old portrait or card', () => {
    const baseDoc = {
      id: 'doc-shafaq-salim',
      numericId: 182,
      slug: 'shafaq-salim',
      name: 'Dr Shafaq Salim',
      imageUrl: '/images/doctors/shafaq-salim.jpg',
      portraitUrl: '/images/doctors/shafaq-salim.jpg',
      cardImageUrl: '/images/doctor-cards/shafaq-salim-card.jpg',
      hasImage: true,
    } as unknown as Doctor

    // Admin cleared both portrait and card image -> explicit null
    const mergedNull = mergeLiveApiDoctor(baseDoc, {
      id: 182,
      slug: 'shafaq-salim',
      name: 'Dr Shafaq Salim',
      imageUrl: null,
      portraitUrl: null,
      cardImageUrl: null,
      hasImage: false,
    })

    expect(mergedNull.imageUrl).toBeNull()
    expect(mergedNull.portraitUrl).toBeNull()
    expect(mergedNull.cardImageUrl).toBeNull()
    expect(mergedNull.hasImage).toBe(false)
    expect(hasDoctorCardImage(mergedNull)).toBe(false)

    // Database __NONE__ sentinel also resolves cleanly to null / no photo
    const mergedSentinel = mergeLiveApiDoctor(baseDoc, {
      id: 182,
      slug: 'shafaq-salim',
      name: 'Dr Shafaq Salim',
      imageUrl: '__NONE__',
      cardImageUrl: '__NONE__',
    })

    expect(mergedSentinel.imageUrl).toBeNull()
    expect(mergedSentinel.portraitUrl).toBeNull()
    expect(mergedSentinel.cardImageUrl).toBeNull()
    expect(mergedSentinel.hasImage).toBe(false)
    expect(hasDoctorCardImage(mergedSentinel)).toBe(false)

    // Verify PHP proxy handles explicit null deletion keys (array_key_exists instead of isset/!empty)
    const phpSrc = fs.readFileSync(path.join(ROOT, 'public/api/proxy.php'), 'utf-8')
    expect(phpSrc).toContain("array_key_exists('imageUrl'")
    expect(phpSrc).toContain("array_key_exists('cardImageUrl'")
  })
})
