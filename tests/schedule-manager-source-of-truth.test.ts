import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import {
  resolveDoctorScheduleForDate,
  resolveActiveStatusTags,
} from '@/lib/business-logic/doctor-schedule-resolver'
import {
  extractDoctorTimingSlots,
  getDoctorOpdSchedule,
} from '@/components/ui/DoctorCard'
import {
  mergeLiveApiDoctor,
  mergeLiveApiDoctorsResponse,
} from '@/lib/business-logic/live-doctor-merge'
import {
  matchesDoctorSearch,
  getDoctorNameMatchPosition,
  getDoctorSearchRelevanceTier,
  tokenizeDoctorSearchQuery,
} from '@/lib/data/doctor-card-map'
import { sortDoctorsByDistinction } from '@/lib/data/specialty-filter'
import { searchCatalog } from '@/lib/business-logic/search-engine'
import type { Doctor } from '@/lib/data/doctors'

const ROOT = path.resolve(__dirname, '..')

describe('Schedule Manager Exclusive Source of Truth & WhatsApp Channel Link', () => {
  it('never leaks static/legacy fallback timings when Schedule Manager sets opdSchedule to empty []', () => {
    const legacyBase = {
      id: 'doc-asso-prof-dr-usman-zafar-ms',
      numericId: 80,
      slug: 'usman-zafar',
      name: 'Asso Prof Dr Usman Zafar',
      displayDays: 'Mon – Sat',
      displayDaysEn: 'Mon – Sat',
      displayDaysUr: 'پیر تا ہفتہ',
      displayTimings: '04:00 PM – 07:00 PM',
      displayTimingsEn: '04:00 PM – 07:00 PM',
      displayTimingsUr: '04:00 PM – 07:00 PM',
      days: 'Mon – Sat',
      daysEn: 'Mon – Sat',
      timings: '04:00 PM – 07:00 PM',
      timingsEn: '04:00 PM – 07:00 PM',
      scheduleEn: 'Mon – Sat · 04:00 PM – 07:00 PM',
      opdSchedule: [
        { days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'], startTime: '04:00 PM', endTime: '07:00 PM' },
      ],
    } as unknown as Doctor

    const liveApiCleared = {
      id: 'doc-asso-prof-dr-usman-zafar-ms',
      numericId: 80,
      slug: 'usman-zafar',
      name: 'Asso Prof Dr Usman Zafar',
      opdSchedule: [],
      statusTags: [],
      displayDays: null,
      displayTimings: null,
      days: '',
      timings: '',
    }

    const merged = mergeLiveApiDoctor(legacyBase, liveApiCleared)
    expect(merged.opdSchedule).toEqual([])
    expect(merged.displayDays).toBeNull()
    expect(merged.displayTimings).toBeNull()
    expect(merged.days).toBe('')
    expect(merged.timings).toBe('')
    expect(merged.scheduleEn).toBe('')

    // Even if stale string fields somehow lingered alongside opdSchedule: [], resolver obeys opdSchedule: []
    const dirtyWithEmptySchedule = {
      ...legacyBase,
      opdSchedule: [],
    } as unknown as Doctor
    const fridayPkt = new Date('2026-11-27T07:00:00Z') // Friday 12:00 PKT
    const resolved = resolveDoctorScheduleForDate(dirtyWithEmptySchedule, fridayPkt, false)
    expect(resolved.hasScheduleToday).toBe(false)
    expect(resolved.hasAnyConfiguredSchedule).toBe(false)
    expect(resolved.todayTimingDisplay).toBeNull()
    expect(resolved.operatingDaysDisplay).toBeNull()
    expect(resolved.statusType).toBeNull()

    expect(extractDoctorTimingSlots(resolved, false, true)).toEqual([])
    expect(getDoctorOpdSchedule(dirtyWithEmptySchedule, false)).toBe('OPD Timings: View on WhatsApp Channel')
  })

  it('shows NO timing in front of OPD Today when today has no slot set in Schedule Manager (Sat configured, Fri empty)', () => {
    const satOnlyDoc = {
      id: '80',
      slug: 'usman-zafar',
      name: 'Asso Prof Dr Usman Zafar',
      displayDays: 'Mon – Sat',
      displayTimings: '04:00 PM – 07:00 PM',
      opdSchedule: [
        {
          id: 'opd_usman-zafar_1',
          days: ['sat'],
          startTime: '12:00 PM',
          endTime: '04:00 PM',
          scheduleNote: 'MEDICAL SPECIALIST (R-1)',
          scheduleVerified: true,
        },
      ],
      statusTags: [],
    } as unknown as Doctor

    const fridayPkt = new Date('2026-11-27T07:00:00Z') // Friday 12:00 PKT
    const friSchedule = resolveDoctorScheduleForDate(satOnlyDoc, fridayPkt, false)

    expect(friSchedule.currentDayKey).toBe('fri')
    expect(friSchedule.hasScheduleToday).toBe(false)
    expect(friSchedule.statusType).toBeNull()
    expect(friSchedule.todayTimingDisplay).toBeNull()
    expect(friSchedule.operatingDaysDisplay).toBe('Sat')
    expect(friSchedule.hasAnyConfiguredSchedule).toBe(true)

    // DoctorCard passes todayOnly = true when rendering OPD Today -> MUST return [] so View on WhatsApp Channel shows in front of OPD Today:
    expect(extractDoctorTimingSlots(friSchedule, false, true)).toEqual([])

    // On Saturday PKT, Saturday's configured timing DOES show in front of OPD Today:
    const saturdayPkt = new Date('2026-11-28T07:00:00Z') // Saturday 12:00 PKT
    const satSchedule = resolveDoctorScheduleForDate(satOnlyDoc, saturdayPkt, false)
    expect(satSchedule.hasScheduleToday).toBe(true)
    expect(extractDoctorTimingSlots(satSchedule, false, true)).toEqual(['12:00 PM – 04:00 PM'])
  })

  it('expires stale statusTags via statusTagsDate even when doctor updatedAt changes on a name edit', () => {
    const yesterdayTagDate = '2026-11-26'
    const todayUpdatedAt = '2026-11-27T08:00:00Z'
    const fridayPkt = new Date('2026-11-27T09:00:00Z')

    // Expired yesterday statusTag MUST return [] today even though doctor record itself was edited today
    const active = resolveActiveStatusTags(['on_leave'], yesterdayTagDate, fridayPkt)
    expect(active).toEqual([])

    // Resolver prioritizes statusTagsDate over doc.updatedAt
    const doc = {
      id: '80',
      slug: 'usman-zafar',
      name: 'Asso Prof Dr Usman Zafar',
      statusTags: ['on_leave'],
      statusTagsDate: yesterdayTagDate,
      updatedAt: todayUpdatedAt,
      opdSchedule: [{ days: ['sat'], startTime: '12:00 PM', endTime: '04:00 PM' }],
    } as unknown as Doctor

    const resolved = resolveDoctorScheduleForDate(doc, fridayPkt, false)
    expect(resolved.statusType).toBeNull()
    expect(resolved.hasScheduleToday).toBe(false)
    expect(resolved.operatingDaysDisplay).toBe('Sat')
  })

  it('verifies DoctorCard and FeaturedDoctorsSection enforce todayOnly WhatsApp fallback & live pool filtering', () => {
    const cardSrc = fs.readFileSync(path.join(ROOT, 'src/components/ui/DoctorCard.tsx'), 'utf-8')
    expect(cardSrc).toContain('extractDoctorTimingSlots(schedule, isUrdu, true)')
    expect(cardSrc).toMatch(/schedule\.hasScheduleToday\s*\?\s*extractDoctorTimingSlots\(schedule,\s*isUrdu,\s*true\)\s*:\s*\[\]/)
    expect(cardSrc).toContain('View on WhatsApp Channel')
    // Ensure WhatsApp channel fallback row renders OPD: + View on WhatsApp Channel in one non-wrapping, non-truncated line
    expect(cardSrc).toContain('whatsappChannelRow')
    expect(cardSrc).toContain("isUrdu ? 'او پی ڈی:' : 'OPD:'")
    const singleLineBlocks = cardSrc.match(/flex items-center gap-1 flex-nowrap min-w-0 w-full whitespace-nowrap/g) || []
    expect(singleLineBlocks.length).toBeGreaterThanOrEqual(1)

    const featSrc = fs.readFileSync(path.join(ROOT, 'src/components/sections/FeaturedDoctorsSection.tsx'), 'utf-8')
    expect(featSrc).toContain('mergeLiveApiDoctor')
    expect(featSrc).toContain('[isFilterActive, searchQuery, selectedSpecialty, doctorsPool]')
  })

  it('updates cleanName when a doctor is renamed and matches partial queries in unified directory results', () => {
    const baseline = {
      id: 'doc-fazal-ghani',
      numericId: 173,
      slug: 'fazal-ghani',
      name: 'Dr Fazal Ghani',
      cleanName: 'Fazal Ghani',
      department: 'Medicine',
      specialty: 'Medical Specialist',
    } as unknown as Doctor

    const renamedLive = mergeLiveApiDoctor(baseline, {
      id: 'doc-fazal-ghani',
      numericId: 173,
      slug: 'fazal-ghani',
      name: 'Dr Yaqoob Koreja',
      cleanName: 'Fazal Ghani', // simulate stale baseline cleanName field
      opdSchedule: [],
    })

    expect(renamedLive.name).toBe('Dr Yaqoob Koreja')
    expect(renamedLive.cleanName).toBe('Yaqoob Koreja')

    // Partial queries must immediately match Dr Yaqoob Koreja publicly, without matching stale "fazal"
    expect(matchesDoctorSearch(renamedLive, 'y')).toBe(true)
    expect(matchesDoctorSearch(renamedLive, 'ya')).toBe(true)
    expect(matchesDoctorSearch(renamedLive, 'yaq')).toBe(true)
    expect(matchesDoctorSearch(renamedLive, 'yaqoob')).toBe(true)
    expect(matchesDoctorSearch(renamedLive, 'kor')).toBe(true)
    expect(matchesDoctorSearch(renamedLive, 'yaqoob koreja')).toBe(true)
    expect(matchesDoctorSearch(renamedLive, 'fazal')).toBe(false)

    // Stacked honorifics strip cleanly for match position
    expect(getDoctorNameMatchPosition({ name: 'Asso Prof Dr Usman Zafar' }, 'usman')).toBe(0)

    // Directory renders unified grid when searching so photo-less matching consultants aren't hidden below Section 1
    const dirSrc = fs.readFileSync(path.join(ROOT, 'src/components/sections/DoctorsDirectoryClient.tsx'), 'utf-8')
    expect(dirSrc).toContain('unifiedFilteredDoctors')
    expect(dirSrc).toContain('hasActiveFilters ? (')
  })

  it('verifies proxy.php uses exact OT status matching and clears legacy schedule strings via applyScheduleStringsFromOpdSchedule', () => {
    const php = fs.readFileSync(path.join(ROOT, 'public/api/proxy.php'), 'utf-8')
    expect(php).toContain('function isExactScheduleStatusRowPhp')
    expect(php).toContain('function applyScheduleStringsFromOpdSchedule')
    expect(php).toContain('function resolveActiveStatusTagsPhp')
    expect(php).not.toContain("strpos(\$note, 'ot') !== false")
    expect(php).not.toContain("strpos(\$start, 'ot') !== false")
    // Verify balanced braces in PHP and strict persistence checks
    expect(php).toContain('function saveProtectedJsonRaw')
    let depth = 0
    for (const ch of php) {
      if (ch === '{') depth++
      else if (ch === '}') depth--
    }
    expect(depth).toBe(0)
  })

  it('handles honorifics, reordered tokens, transliterations, relevance tiers, and live search across all search components', () => {
    const baseBaseline = [
      {
        id: 'doc-nida-yaqoob',
        numericId: 27,
        slug: 'nida-yaqoob',
        name: 'Dr Nida Yaqoob',
        nameEn: 'Dr Nida Yaqoob',
        displayName: 'Dr Nida Yaqoob',
        displayNameEn: 'Dr Nida Yaqoob',
        cleanName: 'Nida Yaqoob',
        isHOD: true, // Higher clinical distinction than general medical officer
        department: 'Dermatology',
        departmentEn: 'Dermatology',
        specialty: 'Dermatology',
        specialtyEn: 'Dermatology',
        displaySpecialty: 'Dermatology',
        displaySpecialtyEn: 'Dermatology',
        designation: 'HOD & Consultant Dermatologist',
        designationEn: 'HOD & Consultant Dermatologist',
        isActive: true,
      },
      {
        id: 'doc-fazal-ghani',
        numericId: 173,
        slug: 'fazal-ghani',
        name: 'Dr Fazal Ghani',
        nameEn: 'Dr Fazal Ghani',
        displayName: 'Dr Fazal Ghani',
        displayNameEn: 'Dr Fazal Ghani',
        cleanName: 'Fazal Ghani',
        department: 'Medicine',
        departmentEn: 'Medicine',
        specialty: 'Medical Specialist',
        specialtyEn: 'Medical Specialist',
        displaySpecialty: 'Medical Specialist',
        displaySpecialtyEn: 'Medical Specialist',
        designation: 'Medical Officer',
        designationEn: 'Medical Officer',
        isActive: true,
      },
    ] as unknown as Doctor[]

    // Simulate cPanel live API returning id 173 renamed to "Dr Yaqoob Koreja"
    const mergedLive = mergeLiveApiDoctorsResponse(baseBaseline, {
      doctors: [
        {
          id: 'doc-fazal-ghani',
          numericId: 173,
          slug: 'fazal-ghani',
          name: 'Dr Yaqoob Koreja',
          opdSchedule: [],
          isActive: true,
        },
      ],
    })

    const yaqoobKoreja = mergedLive.find((d) => d.slug === 'fazal-ghani')!
    expect(yaqoobKoreja.name).toBe('Dr Yaqoob Koreja')
    expect(yaqoobKoreja.cleanName).toBe('Yaqoob Koreja')

    // 1. Honorifics, reordered tokens, partial tokens & transliterations all match cleanly
    expect(matchesDoctorSearch(yaqoobKoreja, 'yaqoob koreja')).toBe(true)
    expect(matchesDoctorSearch(yaqoobKoreja, 'dr yaqoob koreja')).toBe(true)
    expect(matchesDoctorSearch(yaqoobKoreja, 'dr. yaqoob')).toBe(true)
    expect(matchesDoctorSearch(yaqoobKoreja, 'prof. yaqoob')).toBe(true)
    expect(matchesDoctorSearch(yaqoobKoreja, 'koreja yaqoob')).toBe(true)
    expect(matchesDoctorSearch(yaqoobKoreja, 'yaq kor')).toBe(true)
    expect(matchesDoctorSearch(yaqoobKoreja, 'yakoob koreja')).toBe(true)
    expect(matchesDoctorSearch(yaqoobKoreja, 'yaqub')).toBe(true)
    expect(matchesDoctorSearch(yaqoobKoreja, 'fazal')).toBe(false)

    // Dr Nida Yaqoob matches "yaqoob" and "nida yaqoob", but NEVER "yaqoob koreja"
    const nidaYaqoob = mergedLive.find((d) => d.slug === 'nida-yaqoob')!
    expect(matchesDoctorSearch(nidaYaqoob, 'yaqoob')).toBe(true)
    expect(matchesDoctorSearch(nidaYaqoob, 'yaqoob koreja')).toBe(false)

    // 2. Direct name-prefix match (Tier 0) outranks distinction HOD when searching "yaqoob"
    expect(getDoctorSearchRelevanceTier(yaqoobKoreja, 'yaqoob')).toBe(0)
    expect(getDoctorSearchRelevanceTier(nidaYaqoob, 'yaqoob')).toBe(1)
    const ranked = sortDoctorsByDistinction(
      mergedLive.filter((d) => matchesDoctorSearch(d, 'yaqoob')),
      'yaqoob'
    )
    expect(ranked.map((d) => d.name)).toEqual(['Dr Yaqoob Koreja', 'Dr Nida Yaqoob'])

    // 3. Global searchCatalog with live doctors accurately surfaces Dr Yaqoob Koreja
    const catalogSingle = searchCatalog('yaqoob koreja', { typeFilter: 'doctor', doctors: mergedLive })
    expect(catalogSingle.map((r) => r.titleEn)).toEqual(['Dr Yaqoob Koreja'])
    const catalogHonorific = searchCatalog('dr. yaqoob koreja', { typeFilter: 'doctor', doctors: mergedLive })
    expect(catalogHonorific.map((r) => r.titleEn)).toEqual(['Dr Yaqoob Koreja'])

    // 4. Token helper ignores standalone honorifics when meaningful words are present
    expect(tokenizeDoctorSearchQuery('Dr. Yaqoob Koreja').tokens).toEqual(['yaqoob', 'koreja'])
    expect(tokenizeDoctorSearchQuery('Asso Prof Dr Usman').tokens).toEqual(['usman'])

    // 5. Verify UI consumers wire live data & canonical helpers (and static export /search is client-reactive)
    const heroSrc = fs.readFileSync(path.join(ROOT, 'src/components/sections/HeroSection.tsx'), 'utf-8')
    expect(heroSrc).toContain('matchesDoctorSearch')
    expect(heroSrc).toContain('matchesSpecialtyFilter')
    expect(heroSrc).toContain('handleOpenDirectory')

    const headerSrc = fs.readFileSync(path.join(ROOT, 'src/components/navigation/Header.tsx'), 'utf-8')
    expect(headerSrc).toContain('/api/public/doctors')
    expect(headerSrc).toContain('mergeLiveApiDoctorsResponse')

    const mainSearchSrc = fs.readFileSync(path.join(ROOT, 'src/components/ui/MainSearchInput.tsx'), 'utf-8')
    expect(mainSearchSrc).toContain('/api/public/doctors')
    expect(mainSearchSrc).toContain('mergeLiveApiDoctorsResponse')

    const searchClientSrc = fs.readFileSync(path.join(ROOT, 'src/components/sections/SearchResultsClient.tsx'), 'utf-8')
    expect(searchClientSrc).toContain("'use client'")
    expect(searchClientSrc).toContain('useSearchParams')
    expect(searchClientSrc).toContain('/api/public/doctors')
    expect(searchClientSrc).toContain('matchesDoctorSearch')

    const searchPageSrc = fs.readFileSync(path.join(ROOT, 'src/app/[locale]/search/page.tsx'), 'utf-8')
    expect(searchPageSrc).toContain('generateStaticParams')
    expect(searchPageSrc).not.toContain('searchParams')

    const schedSrc = fs.readFileSync(path.join(ROOT, 'src/components/admin/DoctorScheduleManager.tsx'), 'utf-8')
    expect(schedSrc).toContain('tokenizeDoctorSearchQuery')
    expect(schedSrc).toContain('setUnsyncedLocalCount')
    expect(schedSrc).toContain('setOriginalDoctors(JSON.parse(JSON.stringify(loadedFromServer ? sortedServerDoctors : displayDoctors)))')
    expect(schedSrc).toContain('delete v.overrides[item.id]')

    // Verify stale displayName/nameEn in apiDoc never overrides a newer renamed apiDoc.name
    const staleDisplayMerge = mergeLiveApiDoctor(baseBaseline[1], {
      id: 'doc-fazal-ghani',
      numericId: 173,
      slug: 'fazal-ghani',
      name: 'Dr Yaqoob Koreja',
      displayName: 'Dr Fazal Ghani',
      nameEn: 'Dr Fazal Ghani',
      opdSchedule: [],
    })
    expect(staleDisplayMerge.name).toBe('Dr Yaqoob Koreja')
    expect(staleDisplayMerge.displayName).toBe('Dr Yaqoob Koreja')
    expect(staleDisplayMerge.nameEn).toBe('Dr Yaqoob Koreja')
    expect(staleDisplayMerge.cleanName).toBe('Yaqoob Koreja')

    // Verify proxy.php public/doctors override resolver uses chronological timestamp tracking
    const phpSrc = fs.readFileSync(path.join(ROOT, 'public/api/proxy.php'), 'utf-8')
    expect(phpSrc).toContain('$ovrBySlugTs')
    expect(phpSrc).toContain('$ovrByIdTs')

    // Verify individual /doctors/[slug] profile page also hydrates live renames/edits
    const profClientSrc = fs.readFileSync(path.join(ROOT, 'src/components/sections/DoctorProfileClient.tsx'), 'utf-8')
    expect(profClientSrc).toContain('/api/public/doctors?slug=')
    expect(profClientSrc).toContain('mergeLiveApiDoctor')
  })

  it('never allows ZIP deploys or client fallback data to revert live Schedule Manager timings', () => {
    const packPy = fs.readFileSync(path.join(ROOT, 'scripts/pack_production_zip.py'), 'utf-8')
    for (const protectedName of [
      'doctor_overrides.json',
      '.permanent_vault_overrides.json',
      'authoritative_schedule_snapshot.json',
      '.permanent_vault_schedule_snapshot.json',
      'doctors_baseline.json',
      '.permanent_vault_public_baseline.json',
      'admin_doctors_baseline.json',
    ]) {
      expect(packPy).toContain(`'${protectedName}'`)
      expect(packPy).toContain(`('api/data/${protectedName}', False)`)
    }
    expect(packPy).toContain("('api/data/default_doctors_seed.json', True)")
    expect(packPy).toContain("('api/data/default_public_doctors_seed.json', True)")

    const pubSeedRaw = fs.readFileSync(path.join(ROOT, 'public/api/data/default_public_doctors_seed.json'), 'utf-8')
    const pubSeed = JSON.parse(pubSeedRaw)
    expect(Array.isArray(pubSeed)).toBe(true)
    expect(pubSeed.length).toBeGreaterThanOrEqual(140)

    const mgr = fs.readFileSync(path.join(ROOT, 'src/components/admin/DoctorScheduleManager.tsx'), 'utf-8')
    expect(mgr).not.toContain('DOCTORS_DATA')
    expect(mgr).toContain("result.status === 401")
    expect(mgr).toContain('/raazi-operations/login?redirect=/raazi-operations/schedule-manager')
    expect(mgr).toContain('setServerLoadError')
    expect(mgr).toContain('disabled={saving || !serverConnected}')
    expect(mgr).toContain('ScheduleBackupsModal')
    expect(mgr).toContain('/api/admin/schedule/backups')
    expect(mgr).toContain('/api/admin/schedule/restore')

    const php = fs.readFileSync(path.join(ROOT, 'public/api/proxy.php'), 'utf-8')
    expect(php).toContain("if (isset($sDoc['opdSchedule']) && is_array($sDoc['opdSchedule']))")
    expect(php).not.toContain("if (!empty($sDoc['opdSchedule']))")
    expect(php).toContain('saveScheduleHistorySnapshot')
    expect(php).toContain("routeNoQuery === 'admin/schedule/backups'")
    expect(php).toContain("routeNoQuery === 'admin/schedule/restore'")
    expect(php).toContain('default_public_doctors_seed.json')
  })
})
