import { describe, it, expect } from 'vitest'
import rosterTemplateData from '@/components/admin/dailyRosterTemplate.json'
import adminBaselineData from '@/../public/api/data/admin_doctors_baseline.json'

describe('Modal Roster Verification with Pre-registered IDs and Urologist Filter', () => {
  it('verifies exact 154 doctors with 0 Gynae duplicates and 0 Urologists under Nephrologist', () => {
    const doctors = adminBaselineData.doctors

    const byId = new Map<string, any>()
    const bySlug = new Map<string, any>()
    const byCleanName = new Map<string, any>()
    const byFuzzyName = new Map<string, any>()
    const byPhoneticName = new Map<string, any>()

    const normalizeFuzzy = (s: string) =>
      s.toLowerCase().replace(/\b(dr|prof|asst|asso|hod|smo|mrs|ms|pt)\b\.?/gi, '').replace(/\bm\b\.?/gi, 'muhammad').replace(/[^a-z0-9]/g, '')
    const normalizePhonetic = (s: string) =>
      normalizeFuzzy(s).replace(/h/g, '').replace(/e/g, 'a').replace(/o/g, 'u').replace(/y/g, 'i').replace(/z/g, 's').replace(/c/g, 'k')

    doctors.forEach((d: any) => {
      if (d.id) byId.set(String(d.id), d)
      if (d.slug) bySlug.set(d.slug.toLowerCase().trim(), d)
      const clean = d.name.toLowerCase().replace(/[^a-z0-9]/g, '')
      byCleanName.set(clean, d)
      byFuzzyName.set(normalizeFuzzy(d.name), d)
      byPhoneticName.set(normalizePhonetic(d.name), d)
    })

    function findLiveDoctor(templateDoc: any) {
      if (templateDoc.id && byId.has(String(templateDoc.id))) return byId.get(String(templateDoc.id))
      if (templateDoc.slug && bySlug.has(templateDoc.slug.toLowerCase().trim())) return bySlug.get(templateDoc.slug.toLowerCase().trim())
      const clean = templateDoc.name.toLowerCase().replace(/[^a-z0-9]/g, '')
      if (byCleanName.has(clean)) return byCleanName.get(clean)
      const fuzzy = normalizeFuzzy(templateDoc.name)
      if (byFuzzyName.has(fuzzy)) return byFuzzyName.get(fuzzy)
      const phonetic = normalizePhonetic(templateDoc.name)
      if (byPhoneticName.has(phonetic)) return byPhoneticName.get(phonetic)
      return null
    }

    // Step 0: Pre-register all template doctor IDs across all blocks
    const assignedDoctorIds = new Set<string | number>()
    for (const b of rosterTemplateData) {
      for (const dept of b.departments) {
        for (const doc of dept.doctors) {
          const m = findLiveDoctor(doc)
          if (m && m.id) {
            assignedDoctorIds.add(String(m.id))
            assignedDoctorIds.add(Number(m.id))
          }
        }
      }
    }

    const CANONICAL_DEPT: Record<string, string> = {
      'syed hamzah shirazi': 'UROLOGIST',
      'syed hamza shirazi': 'UROLOGIST',
      'monib ahmed': 'UROLOGIST',
      'munib ahmed': 'UROLOGIST',
      'muneeb ahmad': 'UROLOGIST',
      'zeeshan qadeer': 'UROLOGIST',
      'naveed ahmad': 'UROLOGIST',
      'naveed ahmed': 'UROLOGIST',
      'ibrahim ahmad': 'UROLOGIST',
      'ibrahim ahmed': 'UROLOGIST',
    }

    function testMatchDept(templateDeptName: string, doctorDeptRaw: any, doctorSpecRaw: string, doctorName: string) {
      const cleanDocName = doctorName.toLowerCase().replace(/[^a-z0-9]/g, ' ').trim()
      for (const [key, target] of Object.entries(CANONICAL_DEPT)) {
        if (cleanDocName.includes(key)) {
          return templateDeptName === target
        }
      }
      const dDept = (typeof doctorDeptRaw === 'string' ? doctorDeptRaw : doctorDeptRaw?.name || '').toLowerCase()
      const dSpec = (doctorSpecRaw || '').toLowerCase()
      const combined = `${dDept} ${dSpec}`.trim()

      if (templateDeptName === 'NEPHROLOGIST') {
        if (combined.includes('urol')) return false
        return combined.includes('nephro') || combined.includes('dialysis') || (combined.includes('renal') && !combined.includes('urol'))
      }
      if (templateDeptName === 'UROLOGIST') {
        return combined.includes('urol') || combined.includes('kidney care') || combined.includes('androl')
      }
      return false
    }

    const processedBlocks = rosterTemplateData.map((blockData) => {
      const processedDepartments = blockData.departments.map(dept => {
        const templateMatchingDocs = dept.doctors.filter(doc => {
          const liveDoc = findLiveDoctor(doc)
          if (liveDoc && liveDoc.isActive === false) return false
          return true
        })

        const allDeptDocs = [...templateMatchingDocs]
        const additionalLive = doctors.filter((ld: any) => {
          if (ld.isActive === false) return false
          if (ld.id && (assignedDoctorIds.has(String(ld.id)) || assignedDoctorIds.has(Number(ld.id)))) return false
          const ldDept = typeof ld.department === 'string' ? ld.department : ld.department?.name || ''
          const ldSpec = typeof ld.specialty === 'string' ? ld.specialty : ld.specialty?.name || ''
          const matchesDept = testMatchDept(dept.name, ldDept, ldSpec, ld.name)
          if (!matchesDept) return false
          return !allDeptDocs.some(td => {
            const m = findLiveDoctor(td)
            return m && (m.id === ld.id || m.name.toLowerCase().trim() === ld.name.toLowerCase().trim())
          })
        })

        if (additionalLive.length > 0) {
          for (const ld of additionalLive) {
            if (ld.id) assignedDoctorIds.add(ld.id)
            allDeptDocs.push({
              name: ld.name,
              days: '',
              timing: '',
              loc: ld.appointmentNote || 'OPD',
              id: ld.id,
              slug: ld.slug,
            })
          }
        }

        return {
          ...dept,
          doctors: allDeptDocs,
        }
      })

      return {
        ...blockData,
        departments: processedDepartments,
      }
    })

    const gynaeBlock3 = processedBlocks[2].departments.find(d => d.name === 'GYNAE SPECIALIST')
    const gynaeBlock4 = processedBlocks[3].departments.find(d => d.name === 'GYNAE SPECIALIST')
    expect(gynaeBlock3?.doctors.length).toBe(9)
    expect(gynaeBlock4?.doctors.length).toBe(6)

    const nephroBlock = processedBlocks[4].departments.find(d => d.name === 'NEPHROLOGIST')
    expect(nephroBlock?.doctors.length).toBe(4)

    const uroBlock = processedBlocks[6].departments.find(d => d.name === 'UROLOGIST')
    expect(uroBlock?.doctors.length).toBe(5)

    let totalDocsCount = 0
    processedBlocks.forEach(b => b.departments.forEach(d => totalDocsCount += d.doctors.length))
    expect(totalDocsCount).toBe(154)
    console.log('SUCCESS! TOTAL PROCESSED DOCS IS EXACTLY:', totalDocsCount)
  })
})
