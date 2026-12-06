import { describe, it, expect } from 'vitest'
import rosterTemplateData from '@/components/admin/dailyRosterTemplate.json'
import { DOCTORS_DATA } from '@/lib/data/doctors'

describe('Book1 Source of Truth Audit for Daily OPD Roster & System Data', () => {
  it('has exactly 7 blocks and 38 unique departments in dailyRosterTemplate.json', () => {
    expect(rosterTemplateData).toHaveLength(7)
    
    const deptNames: string[] = []
    let totalDocs = 0
    rosterTemplateData.forEach(block => {
      block.departments.forEach(dept => {
        deptNames.push(dept.name)
        totalDocs += dept.doctors.length
      })
    })

    const uniqueDepts = new Set(deptNames)
    // 38 unique departments (GYNAE SPECIALIST appears in Block 3 and Block 4 = 39 dept blocks)
    expect(uniqueDepts.size).toBe(38)
    expect(deptNames).toHaveLength(39)
    expect(totalDocs).toBe(154)
  })

  it('verifies Gynae Specialist has exactly 15 doctors across Block 3 (9) and Block 4 (6) with 0 duplicates', () => {
    const block3Gynae = rosterTemplateData[2].departments.find(d => d.name === 'GYNAE SPECIALIST')
    const block4Gynae = rosterTemplateData[3].departments.find(d => d.name === 'GYNAE SPECIALIST')

    expect(block3Gynae).toBeDefined()
    expect(block4Gynae).toBeDefined()

    expect(block3Gynae!.doctors).toHaveLength(9)
    expect(block4Gynae!.doctors).toHaveLength(6)

    const allGynaeNames = [
      ...block3Gynae!.doctors.map(d => d.name),
      ...block4Gynae!.doctors.map(d => d.name),
    ]

    expect(allGynaeNames).toHaveLength(15)
    const uniqueGynaeNames = new Set(allGynaeNames)
    expect(uniqueGynaeNames.size).toBe(15) // Zero duplicates

    // Verify none of the 5 previously duplicated doctors appear in Block 3
    const duplicateCandidates = [
      'DR SHAHIDA FARRAKH',
      'DR AMARA AROOJ',
      'DR TAHIRA KHALID',
      'DR JAWERIA GULZAR',
      'DR FARAH DEEBA',
    ]

    const block3Names = block3Gynae!.doctors.map(d => d.name)
    duplicateCandidates.forEach(name => {
      expect(block3Names).not.toContain(name)
    })
  })

  it('verifies Nephrologist has exactly 4 doctors and ZERO Urologists in Block 5', () => {
    const block5Nephro = rosterTemplateData[4].departments.find(d => d.name === 'NEPHROLOGIST')
    expect(block5Nephro).toBeDefined()
    expect(block5Nephro!.doctors).toHaveLength(4)

    const nephroNames = block5Nephro!.doctors.map(d => d.name)
    expect(nephroNames).toEqual([
      'DR REHAN ULLAH',
      'DR GHULAM MUSTAFA',
      'DR MALIK ABDUL REHMAN',
      'DR NAVEED SARWAR',
    ])

    // Verify none of the 5 Urologists are in Nephrologist
    const urologistNames = [
      'DR SYED HAMZA SHIRAZI',
      'DR MUNEEB AHMAD',
      'DR ZEESHAN QADEER',
      'DR NAVEED AHMAD',
      'DR IBRAHIM AHMAD',
    ]

    urologistNames.forEach(uName => {
      expect(nephroNames).not.toContain(uName)
    })
  })

  it('verifies Urologist has exactly 5 doctors in Block 7', () => {
    const block7Uro = rosterTemplateData[6].departments.find(d => d.name === 'UROLOGIST')
    expect(block7Uro).toBeDefined()
    expect(block7Uro!.doctors).toHaveLength(5)
  })

  it('verifies specific doctor locations match Book1 specifications', () => {
    const allDocs = rosterTemplateData.flatMap(b => b.departments.flatMap(d => d.doctors))

    // Dietician (DR UMAIRA ASIM): two rows: R-5 and R-9
    const umairaRows = allDocs.filter(d => d.name.includes('UMAIRA ASIM'))
    expect(umairaRows).toHaveLength(2)
    expect(umairaRows.map(d => d.loc)).toEqual(['R-5', 'R-9'])

    // Medical Specialist (DR ABDUL MANAN): R-9
    const manan = allDocs.find(d => d.name === 'DR ABDUL MANAN')
    expect(manan).toBeDefined()
    expect(manan!.loc).toBe('R-9')

    // Orthopedic Surgeon (DR HIDAYAT ULLAH): R-6
    const hidayat = rosterTemplateData[4].departments
      .find(d => d.name === 'ORTHOPEDIC SURGEON')!
      .doctors.find(d => d.name.includes('HIDAYAT'))
    expect(hidayat).toBeDefined()
    expect(hidayat!.loc).toBe('R-6')

    // Pain Management (DR MISBAH ASGHAR): R-10
    const misbahPain = rosterTemplateData[5].departments
      .find(d => d.name === 'PAIN MANAGEMENT')!
      .doctors.find(d => d.name.includes('MISBAH ASGHAR'))
    expect(misbahPain).toBeDefined()
    expect(misbahPain!.loc).toBe('R-10')

    // Dental DR SYED AHMED HUSSAIN SHAH SHIRAZI has SHAH
    const shahShirazi = allDocs.find(d => d.name.includes('SHAH SHIRAZI'))
    expect(shahShirazi).toBeDefined()
    expect(shahShirazi!.name).toBe('DR SYED AHMED HUSSAIN SHAH SHIRAZI')

    // Pediatric Specialist DR QURAT UL AIN
    const quratPeads = rosterTemplateData[5].departments
      .find(d => d.name === 'PEDIATRIC SPECIALIST')!
      .doctors.find(d => d.name.includes('QURAT'))
    expect(quratPeads).toBeDefined()
    expect(quratPeads!.name).toBe('DR QURAT UL AIN')
  })

  it('verifies Dr Abdul Manan is properly mapped to R-9 in DOCTORS_DATA', () => {
    const manan = DOCTORS_DATA.find(d => d.slug === 'abdul-manan-medicine')
    expect(manan).toBeDefined()
    expect(manan!.blockCode).toBe('R-9')
    expect(manan!.displayLocationCode).toBe('R-9')
  })
})
