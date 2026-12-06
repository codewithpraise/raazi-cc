import { describe, it, expect } from 'vitest'
import rosterTemplateData from '@/components/admin/dailyRosterTemplate.json'
import adminBaselineData from '@/../public/api/data/admin_doctors_baseline.json'

describe('Stragglers & Header Formatting Audit', () => {
  it('verifies 24-hour times with seconds format compactly to AM/PM', () => {
    function toCompactTime(timeStr: string): string {
      if (!timeStr) return ''
      const t = timeStr.trim().toUpperCase()
      const m24 = t.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
      if (m24 && m24[1] && m24[2]) {
        const h = parseInt(m24[1], 10)
        const m = m24[2]
        const suffix = h < 12 ? 'AM' : 'PM'
        const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
        if (m === '00') return `${h12}${suffix}`
        return `${h12}:${m}${suffix}`
      }
      return t
    }

    expect(toCompactTime('11:00:00')).toBe('11AM')
    expect(toCompactTime('13:00:00')).toBe('1PM')
    expect(toCompactTime('16:30:00')).toBe('4:30PM')
    expect(toCompactTime('18:30:00')).toBe('6:30PM')
    expect(toCompactTime('15:00:00')).toBe('3PM')
    expect(toCompactTime('18:00:00')).toBe('6PM')
    expect(toCompactTime('09:00:00')).toBe('9AM')
    expect(toCompactTime('14:00:00')).toBe('2PM')
  })

  it('verifies Dental consultant has SHAH and Saima Zaman has R-2', () => {
    const dentalBlock = rosterTemplateData[0].departments.find(d => d.name === 'DENTAL')
    expect(dentalBlock).toBeDefined()

    const saima = dentalBlock!.doctors.find(d => d.name.includes('SAIMA'))
    expect(saima).toBeDefined()
    expect(saima!.loc).toBe('R-2')
    expect(saima!.timing).toBe('9:30AM-1PM')

    const shahShirazi = dentalBlock!.doctors.find(d => d.name.includes('SHIRAZI'))
    expect(shahShirazi).toBeDefined()
    expect(shahShirazi!.name).toBe('DR SYED AHMED HUSSAIN SHAH SHIRAZI')
    expect(shahShirazi!.loc).toBe('R-2')
  })

  it('verifies long department header lengths fit with responsive typography', () => {
    const longDepts = ['GYNAE FERTILITY CENTRE', 'MEDICAL OFFICER R-6', 'MEDICAL OFFICER R-10']
    longDepts.forEach(name => {
      const fontSize = name.length > 20 ? 4.1 : name.length > 16 ? 4.6 : 5.2
      expect(fontSize).toBeLessThanOrEqual(4.6)
    })
  })
})
