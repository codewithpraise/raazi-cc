import fs from 'fs'
import path from 'path'
import { DOCTORS_DATA } from '../src/lib/data/doctors'
import { DEPARTMENTS_DATA } from '../src/lib/data/departments'
import { getDoctorCardImageUrl } from '../src/lib/data/doctor-card-map'

function resolveDoctorGender(name?: string, title?: string, fallbackGender?: string): 'male' | 'female' {
  if (fallbackGender === 'female' || fallbackGender === 'male') return fallbackGender
  if (title === 'Ms.' || title === 'Mrs.') return 'female'
  const n = (name || '').toLowerCase()
  if (n.includes('misbah')) return 'female'
  const femaleKeywords = [
    'misbah', 'ramlah', 'aisha', 'ayesha', 'fatima', 'saba', 'saima', 'fakhra', 'bushra',
    'noshaba', 'zarqa', 'farhat', 'sadia', 'uzma', 'rabia', 'rabeea', 'amna', 'mariam',
    'maryam', 'shazia', 'nighat', 'samina', 'tahira', 'sobia', 'shifa', 'lubna', 'sehar',
    'maimoona', 'arooba', 'beenish', 'amara', 'naima', 'farukh', 'farzana', 'fouzia',
    'fauzia', 'shaista', 'shaiza', 'tayaba', 'tayyaba', 'sidra', 'umaira', 'zohra',
    'madiha', 'raffia', 'nahid', 'nida', 'qurat', 'kiran', 'farah', 'farha', 'hina',
    'javaria', 'naila', 'mudassira', 'nazish', 'nabila', 'humaira', 'sajida', 'rukhsana',
    'saleha', 'madeeha', 'ruwaida', 'afia', 'shehzadi', 'kanwal', 'jabeen', 'shaheen'
  ]
  if (femaleKeywords.some(kw => n.includes(kw))) {
    return 'female'
  }
  return 'male'
}

const targetDir = path.join(process.cwd(), 'public', 'api', 'data')
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true })
}

// 1. Generate Public Doctors Baseline
const publicDoctors = DOCTORS_DATA.map((doc, idx) => {
  const gender = doc.gender || resolveDoctorGender(doc.name, doc.title)
  const defaultDemi = gender === 'female'
    ? '/media/doctors/portraits-normalized/female-demi.webp'
    : '/media/doctors/portraits-normalized/male-demi.webp'
  const photoUrl = doc.imageUrl || doc.portraitUrl || defaultDemi
  const hasImage = Boolean(doc.imageUrl && !doc.imageUrl.includes('demi') && !doc.imageUrl.includes('avatar'))
  const cardImg = doc.cardImageUrl || (doc.slug ? getDoctorCardImageUrl(doc.slug) : null) || null

  return {
    id: doc.id || `doc-${doc.slug || idx + 1}`,
    numericId: idx + 1,
    slug: doc.slug,
    name: doc.name || doc.displayName,
    nameEn: doc.nameEn || doc.displayNameEn || doc.name,
    nameUr: doc.nameUr || doc.displayNameUr || doc.name,
    displayName: doc.displayName || doc.name,
    displayNameEn: doc.displayNameEn || doc.nameEn || doc.name,
    displayNameUr: doc.displayNameUr || doc.nameUr || doc.name,
    cleanName: doc.cleanName || (doc.name || '').replace(/^(Dr\.|Prof\.|Assoc\.|Asst\.|Brig\.)\s*/i, '').trim(),
    specialty: doc.specialty || doc.displaySpecialty || doc.designation || 'Consultant',
    specialtyEn: doc.specialtyEn || doc.displaySpecialtyEn || doc.specialty || 'Consultant',
    specialtyUr: doc.specialtyUr || doc.displaySpecialtyUr || doc.specialtyUr || 'کنسلٹنٹ',
    displaySpecialty: doc.displaySpecialty || doc.specialty,
    displaySpecialtyEn: doc.displaySpecialtyEn || doc.specialtyEn || doc.specialty,
    displaySpecialtyUr: doc.displaySpecialtyUr || doc.specialtyUr || doc.specialtyUr,
    designation: doc.designation || 'Consultant',
    designationEn: doc.designationEn || doc.designation || 'Consultant',
    designationUr: doc.designationUr || 'کنسلٹنٹ',
    department: doc.department || '',
    departmentEn: doc.departmentEn || doc.department || '',
    departmentUr: doc.departmentUr || '',
    departmentSlug: doc.departmentSlug || '',
    facilitySlug: doc.facilitySlug || 'main-hospital',
    qualification: doc.qualification || doc.displayQualification || '',
    qualifications: doc.qualifications || doc.displayQualification || doc.qualification || '',
    displayQualification: doc.displayQualification || doc.qualification || '',
    days: doc.days || doc.displayDays || '',
    daysEn: doc.daysEn || doc.displayDaysEn || doc.days || '',
    daysUr: doc.daysUr || doc.displayDaysUr || '',
    displayDays: doc.displayDays || doc.days || null,
    displayDaysEn: doc.displayDaysEn || doc.daysEn || doc.days || null,
    displayDaysUr: doc.displayDaysUr || doc.daysUr || null,
    timings: doc.timings || doc.displayTimings || '',
    timingsEn: doc.timingsEn || doc.displayTimingsEn || doc.timings || '',
    timingsUr: doc.timingsUr || doc.displayTimingsUr || '',
    displayTimings: doc.displayTimings || doc.timings || null,
    displayTimingsEn: doc.displayTimingsEn || doc.displayTimings || null,
    displayTimingsUr: doc.displayTimingsUr || null,
    scheduleEn: doc.scheduleEn || doc.displayTimings || '',
    scheduleUr: doc.scheduleUr || doc.displayTimingsUr || '',
    displayLocationCode: doc.displayLocationCode || null,
    displayLocationName: doc.displayLocationName || 'Alkhidmat Raazi Hospital Rawalpindi',
    displayLocationNameUr: doc.displayLocationNameUr || 'الخدمت راضی ہسپتال راولپنڈی',
    contactPhone: '051 111 122 333',
    verified: Boolean(doc.verified),
    portraitUrl: photoUrl,
    mapUrl: doc.mapUrl || null,
    hasImage,
    imageUrl: photoUrl,
    cardImageUrl: cardImg,
    statusTags: doc.statusTags || [],
    specialtyStatus: 'approved',
    scheduleStatus: doc.scheduleStatus || (doc.displayTimings ? 'approved' : 'withheld_missing'),
    locationStatus: 'confirmed_mapped',
    activeStatus: 'active',
    isHOD: Boolean(doc.isHOD),
    isMedicalSuperintendent: Boolean(doc.isMedicalSuperintendent),
    academicRank: doc.academicRank || undefined,
    academicRankUr: doc.academicRankUr || undefined,
    isVisitingSurgeon: Boolean(doc.isVisitingSurgeon),
    visitingNote: doc.visitingNote || undefined,
    visitingNoteUr: doc.visitingNoteUr || undefined,
    isFertilitySpecialist: Boolean(doc.isFertilitySpecialist),
    isAdditionalConsultant: Boolean(doc.isAdditionalConsultant),
    gender,
    opdSchedule: doc.opdSchedule || [],
  }
})

// 2. Generate Admin Schedule Manager Doctors Baseline
const departmentMap = new Map<string, { id: number; name: string; slug: string }>()
DEPARTMENTS_DATA.forEach((dept, idx) => {
  departmentMap.set(dept.slug, { id: idx + 1, name: dept.nameEn, slug: dept.slug })
  departmentMap.set(dept.nameEn.toLowerCase(), { id: idx + 1, name: dept.nameEn, slug: dept.slug })
})

const adminDoctors = DOCTORS_DATA.map((doc, idx) => {
  const gender = doc.gender || resolveDoctorGender(doc.name, doc.title)
  const defaultDemi = gender === 'female'
    ? '/media/doctors/portraits-normalized/female-demi.webp'
    : '/media/doctors/portraits-normalized/male-demi.webp'
  const photoUrl = doc.imageUrl || doc.portraitUrl || defaultDemi
  const cardImg = doc.cardImageUrl || (doc.slug ? getDoctorCardImageUrl(doc.slug) : null) || null
  const deptObj = (doc.departmentSlug && departmentMap.get(doc.departmentSlug)) ||
                  (doc.department && departmentMap.get(doc.department.toLowerCase())) ||
                  null

  return {
    id: idx + 1,
    docIdString: doc.id || `doc-${doc.slug}`,
    name: doc.name || doc.displayName,
    nameUrdu: doc.nameUr || doc.displayNameUr || '',
    title: doc.title || 'Dr.',
    slug: doc.slug,
    gender,
    imageUrl: photoUrl,
    cardImageUrl: cardImg,
    statusTags: doc.statusTags || [],
    designation: doc.designation || 'Consultant',
    pmdc: doc.pmdc || '',
    isActive: true,
    department: deptObj,
    specialty: {
      id: idx + 1,
      name: doc.specialty || doc.displaySpecialty || doc.designation || 'Consultant',
      slug: doc.slug,
    },
    opdSchedule: (Array.isArray(doc.opdSchedule) && doc.opdSchedule.length > 0)
      ? doc.opdSchedule
      : (doc.days && doc.timings)
      ? [{
          id: `row-${idx + 1}-1`,
          days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
          startTime: doc.timings,
          endTime: '',
          scheduleNote: '',
          scheduleVerified: true,
        }]
      : [],
    appointmentNote: '',
    verificationMetadata: {
      verificationStatus: 'verified_by_hospital',
      verifiedBy: 'Alkhidmat Hospital Administration',
      lastVerifiedAt: new Date().toISOString(),
    },
    updatedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  }
})

const departments = DEPARTMENTS_DATA.map((d, idx) => ({
  id: idx + 1,
  name: d.nameEn,
  slug: d.slug,
}))

const specialties = Array.from(new Set(DOCTORS_DATA.map(d => d.specialty || d.displaySpecialty).filter(Boolean))).map((s, idx) => ({
  id: idx + 1,
  name: s,
  slug: s!.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
}))

fs.writeFileSync(
  path.join(targetDir, 'doctors_baseline.json'),
  JSON.stringify(publicDoctors, null, 2),
  'utf8'
)

fs.writeFileSync(
  path.join(targetDir, 'admin_doctors_baseline.json'),
  JSON.stringify({
    success: true,
    total: adminDoctors.length,
    doctors: adminDoctors,
    departments,
    specialties,
  }, null, 2),
  'utf8'
)

console.log(`SUCCESS: Generated baseline in ${targetDir}`)
console.log(`Public doctors: ${publicDoctors.length}`)
console.log(`Admin doctors: ${adminDoctors.length}`)
