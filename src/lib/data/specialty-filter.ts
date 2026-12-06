/**
 * Canonical Specialty Filter & Doctor Distinction Ranking System
 * Governs the specialty filter options, parent department grouping, and distinction-based sorting.
 */

import type { Doctor } from './doctors'
import { getDoctorNameMatchPosition, getDoctorSearchRelevanceTier } from './doctor-card-map'

export interface SpecialtyFilterOption {
  id: string
  labelEn: string
  labelUr: string
  // Canonical specialty keys that this parent option matches
  matchSpecialties: string[]
  // Explicit exclusions to guarantee zero leakage (e.g. Anaesthesiology never matches Medicine)
  excludeSpecialties?: string[]
}

export const SPECIALTY_FILTER_OPTIONS: SpecialtyFilterOption[] = [
  {
    id: 'anaesthesiology',
    labelEn: 'Anaesthesiology',
    labelUr: 'اینستھیزیالوجی',
    matchSpecialties: ['anaesthesiology', 'anesthesiology', 'anaesthesia', 'anesthesia', 'pain medicine', 'anaesthesiologist', 'anesthesiologist'],
  },
  {
    id: 'audiology',
    labelEn: 'Audiology',
    labelUr: 'آڈیالوجی و سماعت',
    matchSpecialties: ['audiology', 'audiologist', 'hearing', 'speech'],
  },
  {
    id: 'breast-surgery',
    labelEn: 'Breast Surgery',
    labelUr: 'بریسٹ سرجری',
    matchSpecialties: ['breast surgery', 'breast'],
  },
  {
    id: 'cardiology',
    labelEn: 'Cardiology & Interventional Cardiology',
    labelUr: 'کارڈیالوجی و انٹروینشنل کارڈیالوجی',
    matchSpecialties: ['cardiology', 'cardiac', 'interventional cardiology', 'cardiology & cardiac care unit (ccu)', 'cardiologist', 'ccu'],
  },
  {
    id: 'clinical-nutrition',
    labelEn: 'Clinical Nutrition',
    labelUr: 'غذائیت و نیوٹریشن',
    matchSpecialties: ['clinical nutrition', 'nutritionist', 'nutrition', 'dietetics', 'dietician', 'clinical nutrition & dietetics'],
  },
  {
    id: 'dentistry-maxillofacial',
    labelEn: 'Dentistry & Maxillofacial Surgery',
    labelUr: 'دندان سازی و میکسیلو فیشل سرجری',
    matchSpecialties: [
      'dentistry',
      'dental',
      'dentist',
      'dental surgery',
      'dental surgery & oral health',
      'oral health',
      'oral & maxillofacial surgery',
      'maxillofacial surgery',
      'maxillofacial',
      'teeth',
      'oral',
    ],
  },
  {
    id: 'dermatology',
    labelEn: 'Dermatology',
    labelUr: 'امراض جلد و کاسمیٹولوجی',
    matchSpecialties: ['dermatology', 'dermatology & cosmetology', 'cosmetology', 'dermatologist', 'skin'],
  },
  {
    id: 'ent',
    labelEn: 'ENT (Ear, Nose, Throat)',
    labelUr: 'ناک، کان، گلا (ای این ٹی)',
    matchSpecialties: [
      'ent',
      'ear, nose & throat',
      'ear, nose, throat',
      'ear, nose & throat (ent)',
      'ear',
      'nose',
      'throat',
      'otolaryngology',
      'ent specialist',
    ],
  },
  {
    id: 'gastroenterology',
    labelEn: 'Gastroenterology & Hepatology',
    labelUr: 'شعبہ معدہ و جگر',
    matchSpecialties: ['gastroenterology', 'hepatology', 'gastroenterology & hepatology', 'gastro', 'gastroenterologist', 'hepatologist', 'liver'],
  },
  {
    id: 'general-surgery',
    labelEn: 'General & Laparoscopic Surgery',
    labelUr: 'جنرل و لیپروسکوپک سرجری',
    matchSpecialties: ['general surgery', 'surgery', 'laparoscopic surgery', 'general & laparoscopic surgery', 'laparoscopic', 'surgeon'],
  },
  {
    id: 'gynaecology-fertility',
    labelEn: 'Gynaecology, Obstetrics & Fertility',
    labelUr: 'امراض نسواں، زچگی و زرخیزی',
    matchSpecialties: [
      'gynaecology',
      'gynecology',
      'gynaecology & fertility',
      'obstetrics & gynaecology',
      'obstetrics & gynaecology (maternity complex)',
      'obs & gynae',
      'fertility',
      'maternity',
      'obstetric',
      'gynaecologist',
      'gynecologist',
    ],
  },
  {
    id: 'medicine',
    labelEn: 'Medicine & Diabetology',
    labelUr: 'شعبہ میڈیسن و ذیابیطس',
    matchSpecialties: [
      'medicine',
      'internal medicine',
      'internal medicine & diabetology',
      'medical specialist & diabetologist',
      'medical specialist',
      'diabetologist',
      'diabetology',
      'general physician',
    ],
    excludeSpecialties: ['anaesthesiology', 'anesthesiology', 'pain medicine'],
  },
  {
    id: 'nephrology',
    labelEn: 'Nephrology & Dialysis',
    labelUr: 'شعبہ امراض گردہ و ڈائیلاسز',
    matchSpecialties: ['nephrology', 'nephrology & dialysis unit', 'dialysis', 'nephrologist', 'kidney care'],
  },
  {
    id: 'neurology',
    labelEn: 'Neurology',
    labelUr: 'شعبہ نیورولوجی و اعصابی سرجری',
    matchSpecialties: [
      'neurology',
      'neuro physician',
      'neurophysician',
      'neurosurgery',
      'neuro surgeon',
      'neurosurgeon',
      'neurology & neuro sciences',
      'neurosurgery & spine center',
      'spine',
    ],
  },
  {
    id: 'oncology',
    labelEn: 'Oncology',
    labelUr: 'شعبہ آنکولوجی و کینسر کیئر',
    matchSpecialties: ['oncology', 'cancer', 'oncology & cancer care', 'oncologist'],
  },
  {
    id: 'ophthalmology',
    labelEn: 'Ophthalmology (Eye Care)',
    labelUr: 'شعبہ امراض چشم (آنکھیں)',
    matchSpecialties: ['ophthalmology', 'eye', 'ophthalmology (eye care)', 'eye care', 'ophthalmologist', 'vision'],
  },
  {
    id: 'orthopaedics',
    labelEn: 'Orthopaedics & Joint Care',
    labelUr: 'شعبہ آرتھوپیڈکس و ہڈی جوڑ',
    matchSpecialties: [
      'orthopedic',
      'orthopaedics',
      'orthopaedics & trauma surgery',
      'paediatric orthopaedics',
      'club foot',
      'orthotics & prosthetics',
      'orthopedic surgeon',
      'orthopaedic surgeon',
      'trauma surgery',
      'joint care',
    ],
  },
  {
    id: 'paediatric-specialists-surgeons',
    labelEn: 'Paediatric Specialists & Surgeons',
    labelUr: 'ماہرین امراض اطفال و پیڈیاٹرک سرجری',
    matchSpecialties: [
      'paediatrics',
      'pediatrics',
      'pediatrics & neonatal intensive care (nicu)',
      'paediatric surgery',
      'pediatric surgery',
      'paediatric orthopaedics',
      'club foot',
      'orthotics & prosthetics',
      'nicu',
      'neonatal',
      'pediatrician',
      'paediatrician',
    ],
  },
  {
    id: 'pathology-histopathology',
    labelEn: 'Pathology & Histopathology',
    labelUr: 'شعبہ پیتھالوجی و ہسٹوپیتھالوجی',
    matchSpecialties: ['pathology', 'histopathology', 'laboratory medicine', 'pathologist'],
  },
  {
    id: 'physiotherapy',
    labelEn: 'Physiotherapy & Rehabilitation',
    labelUr: 'شعبہ فزیوتھراپی و بحالی',
    matchSpecialties: ['physiotherapy', 'physiotherapy & rehabilitation', 'rehabilitation', 'physiotherapist', 'physical therapy'],
  },
  {
    id: 'plastic-surgery',
    labelEn: 'Plastic Surgery',
    labelUr: 'پلاسٹک و کاسمیٹک سرجری',
    matchSpecialties: ['plastic surgery', 'plastic', 'reconstructive surgery', 'plastic surgeon'],
  },
  {
    id: 'psychiatry-psychology',
    labelEn: 'Psychiatry & Psychology',
    labelUr: 'شعبہ نفسیات و کلینیکل سائیکالوجی',
    matchSpecialties: [
      'psychiatry',
      'clinical psychology',
      'psychology',
      'psychologist',
      'psychiatrist',
      'psychiatry & behavioral sciences',
      'behavioral sciences',
    ],
  },
  {
    id: 'pulmonology',
    labelEn: 'Pulmonology (Chest Care)',
    labelUr: 'شعبہ پلمونالوجی و امراض سینہ',
    matchSpecialties: ['pulmonology', 'pulmonology & chest medicine', 'chest medicine', 'chest', 'pulmonologist', 'respiratory'],
  },
  {
    id: 'radiology-imaging',
    labelEn: 'Radiology, Sonology & Ultrasound',
    labelUr: 'شعبہ ریڈیالوجی، سونولوجی و الٹراساؤنڈ',
    matchSpecialties: [
      'radiology',
      'radiology & diagnostic imaging',
      'radiology & imaging',
      'imaging',
      'sonology',
      'ultrasound',
      'sonology & ultrasound',
      'radiologist',
      'sonologist',
    ],
  },
  {
    id: 'rheumatology',
    labelEn: 'Rheumatology',
    labelUr: 'شعبہ امراض مفاصل و ریومیٹولوجی',
    matchSpecialties: ['rheumatology', 'rheumatology & autoimmune', 'autoimmune', 'rheumatologist', 'arthritis'],
  },
  {
    id: 'urology',
    labelEn: 'Urology',
    labelUr: 'شعبہ یورولوجی و امراض مثانہ',
    matchSpecialties: ['urology', 'urology & kidney care', 'urologist'],
  },
]

/**
 * Returns human-readable label list for the dropdown select in given locale.
 * Automatically extends static canonical options with any newly created departments or specialties
 * present in live doctors or master catalog.
 */
export function getSpecialtyFilterDropdownList(
  locale: string = 'en',
  doctors: Doctor[] = [],
  catalogDepartments: Array<{ name?: string; nameEn?: string; nameUr?: string; nameUrdu?: string; slug?: string }> = []
): Array<{ id: string; label: string }> {
  const isUrdu = locale === 'ur'
  const out: Array<{ id: string; label: string }> = SPECIALTY_FILTER_OPTIONS.map((opt) => ({
    id: opt.id,
    label: isUrdu ? opt.labelUr : opt.labelEn,
  }))

  const seenIds = new Set(out.map((o) => o.id.toLowerCase()))
  const seenLabels = new Set(out.map((o) => o.label.toLowerCase().trim()))

  const isCoveredByCanonicalOption = (rawName: string, rawSlug: string): boolean => {
    const nLower = rawName.toLowerCase().trim()
    const sLower = rawSlug.toLowerCase().trim()
    if (!nLower && !sLower) return true
    if (nLower === 'general' || nLower === 'opd' || sLower === 'general') return true
    return SPECIALTY_FILTER_OPTIONS.some((opt) => {
      if (opt.id.toLowerCase() === sLower || opt.labelEn.toLowerCase() === nLower) return true
      return opt.matchSpecialties.some((k) => {
        if (k === nLower || k === sLower) return true
        // Avoid over-broad single-word tokens swallowing new distinct departments like "Hepatobiliary Surgery"
        const broadTokens = new Set(['surgery', 'surgeon', 'medicine', 'care', 'liver', 'skin', 'bone', 'joint', 'heart', 'brain', 'ear', 'nose', 'throat', 'dental', 'teeth', 'oral', 'chest', 'pain', 'child', 'children', 'women', 'lady', 'diet', 'cancer', 'eye'])
        if (broadTokens.has(k)) return false
        return k.length >= 4 && (nLower.includes(k) || sLower.includes(k))
      })
    })
  }

  const maybeAddDynamicDept = (rawName: string, rawSlug: string, rawUr?: string) => {
    const cleanName = String(rawName || '').trim()
    if (!cleanName) return
    const cleanSlug =
      String(rawSlug || '')
        .toLowerCase()
        .trim() ||
      cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
    if (!cleanSlug || isCoveredByCanonicalOption(cleanName, cleanSlug)) return
    const label = isUrdu && rawUr?.trim() ? rawUr.trim() : cleanName
    if (seenIds.has(cleanSlug) || seenLabels.has(label.toLowerCase())) return
    seenIds.add(cleanSlug)
    seenLabels.add(label.toLowerCase())
    out.push({ id: cleanSlug, label })
  }

  for (const cd of catalogDepartments || []) {
    if (!cd) continue
    maybeAddDynamicDept(cd.nameEn || cd.name || '', cd.slug || '', cd.nameUr || cd.nameUrdu)
  }

  for (const doc of doctors || []) {
    if (!doc) continue
    const dName = typeof doc.department === 'string'
      ? doc.department
      : (doc.departmentEn || (doc.department as any)?.name || '')
    const dSlug = doc.departmentSlug || (typeof doc.department === 'object' ? (doc.department as any)?.slug : '') || ''
    maybeAddDynamicDept(dName, dSlug, doc.departmentUr)
  }

  return out.sort((a, b) => a.label.localeCompare(b.label))
}

/**
 * Matches a doctor against a selected filter value.
 * Accepts filter option id, English label, Urdu label, or legacy raw specialty names.
 */
export function matchesSpecialtyFilter(doctor: Doctor, selectedFilter: string): boolean {
  if (!selectedFilter || selectedFilter === 'all') return true

  const filterNorm = selectedFilter.trim().toLowerCase()

  // Find matching option config
  const option = SPECIALTY_FILTER_OPTIONS.find((opt) => {
    return (
      opt.id.toLowerCase() === filterNorm ||
      opt.labelEn.toLowerCase() === filterNorm ||
      opt.labelUr.trim() === selectedFilter.trim() ||
      opt.matchSpecialties.includes(filterNorm)
    )
  })

  const docSpecEn = (doctor.displaySpecialtyEn || doctor.specialtyEn || doctor.specialty || '').trim().toLowerCase()
  const docDeptEn = (typeof doctor.department === 'string' ? doctor.department : doctor.departmentEn || (doctor.department as any)?.name || '').trim().toLowerCase()
  const docDeptSlug = (doctor.departmentSlug || (typeof doctor.department === 'object' && (doctor.department as any)?.slug) || '').trim().toLowerCase()

  // Check explicit exclusions first (e.g. Anaesthesiology never matches Medicine)
  if (option?.excludeSpecialties?.some((ex) => docSpecEn.includes(ex) || docDeptEn.includes(ex))) {
    return false
  }

  // Explicit support for Dr Hidayat Ullah in Paediatric Specialists & Surgeons per client directive
  if (
    (option?.id === 'paediatric-specialists-surgeons' || filterNorm === 'paediatric-specialists-surgeons') &&
    (doctor.id === 'doc-hidayat-ullah' || doctor.slug === 'hidayat-ullah')
  ) {
    return true
  }

  // If option matched, check against option's canonical matchSpecialties
  if (option) {
    return option.matchSpecialties.some((key) => {
      return (
        docSpecEn === key ||
        docDeptEn === key ||
        docDeptSlug === key ||
        docSpecEn.startsWith(key) ||
        docDeptEn.startsWith(key) ||
        (key.length >= 3 && (docSpecEn.includes(key) || docDeptEn.includes(key) || docDeptSlug.includes(key)))
      )
    })
  }

  // Fallback: exact match by department name, department slug, or specialty name/slug (supports dynamically created departments)
  const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  const docDeptSlugDerived = docDeptSlug || (docDeptEn ? slugify(docDeptEn) : '')
  const docSpecSlugDerived = docSpecEn ? slugify(docSpecEn) : ''
  return (
    docSpecEn === filterNorm ||
    docDeptEn === filterNorm ||
    docDeptSlug === filterNorm ||
    docDeptSlugDerived === filterNorm ||
    docSpecSlugDerived === filterNorm
  )
}

/**
 * Academic badge helper: Professor, Associate Professor, Assistant Professor
 */
export function getDoctorAcademicRankBadge(doctor: Doctor, isUrdu = false): string | null {
  if (doctor.academicRank) {
    return isUrdu ? (doctor.academicRankUr || doctor.academicRank) : doctor.academicRank
  }
  const name = doctor.displayName || doctor.name || ''
  const desig = doctor.designation || doctor.designationEn || ''
  const combined = `${name} ${desig}`.toLowerCase()

  if (combined.includes('asso prof') || combined.includes('associate professor')) {
    return isUrdu ? 'ایسوسی ایٹ پروفیسر' : 'Associate Professor'
  }
  if (combined.includes('asst. prof') || combined.includes('asst prof') || combined.includes('assistant professor')) {
    return isUrdu ? 'اسسٹنٹ پروفیسر' : 'Assistant Professor'
  }
  if (combined.includes('prof dr') || combined.includes('professor')) {
    return isUrdu ? 'پروفیسر' : 'Professor'
  }
  return null
}

/**
 * Calculates distinction count for a doctor:
 * 1. HOD (+1)
 * 2. Academic Rank (Prof, Asso Prof, Asst Prof) (+1)
 * 3. Medical Superintendent (+1)
 * 4. Specialist tag (Fertility Specialist, Medical Specialist, etc.) (+1)
 */
export function getDoctorDistinctionScore(doctor: Doctor): number {
  let score = 0

  // 1. HOD Distinction
  if (doctor.isHOD) {
    score++
  }

  // 2. Academic Rank (Professor / Associate Professor / Assistant Professor)
  if (getDoctorAcademicRankBadge(doctor)) {
    score++
  }

  // 3. Medical Superintendent Distinction
  if (doctor.isMedicalSuperintendent || doctor.slug === 'usman-zafar' || doctor.id === 'doc-asso-prof-dr-usman-zafar-ms') {
    score++
  }

  // 4. Specialist Distinction (Fertility Specialist, Medical Specialist & Diabetologist, etc.)
  const specText = `${doctor.displaySpecialtyEn || doctor.specialtyEn || ''} ${doctor.designation || ''} ${doctor.displayName || ''}`.toLowerCase()
  if (doctor.isFertilitySpecialist || specText.includes('specialist')) {
    score++
  }

  return score
}

/**
 * Universal Doctor Sorting by Distinction Count (with Search Relevance & Alphabetical tie-breakers)
 * - Doctors with MORE distinction tags always come first.
 * - Doctors with fewer/no distinction tags come after.
 * - If a search query is active, tie-break by name match position.
 * - Finally, tie-break alphabetically.
 */
/**
 * Sort doctors by Search Relevance Tier (when query provided) -> Match Position -> Distinction Score descending -> Alphabetical.
 */
export function sortDoctorsByDistinction(doctors: Doctor[], rawQuery?: string): Doctor[] {
  const query = rawQuery?.trim().toLowerCase() || ''

  return [...doctors].sort((a, b) => {
    if (query) {
      // 1. Direct query relevance tier (0: name starts with query -> 1: all tokens start name words -> 2: name substring/phonetic -> 3: specialty/dept/qualification)
      const tierA = getDoctorSearchRelevanceTier(a, query)
      const tierB = getDoctorSearchRelevanceTier(b, query)
      if (tierA !== tierB) return tierA - tierB

      // 2. Earlier match position in doctor's name
      const posA = getDoctorNameMatchPosition(a, query)
      const posB = getDoctorNameMatchPosition(b, query)
      if (posA !== posB) return posA - posB
    }

    // 3. Distinction count descending (HOD, Prof, Specialist, MS)
    const scoreA = getDoctorDistinctionScore(a)
    const scoreB = getDoctorDistinctionScore(b)
    if (scoreB !== scoreA) {
      return scoreB - scoreA
    }

    // 4. Alphabetical tie-break by English display name
    const nameA = a.displayNameEn || a.displayName || a.name || ''
    const nameB = b.displayNameEn || b.displayName || b.name || ''
    return nameA.localeCompare(nameB)
  })
}
