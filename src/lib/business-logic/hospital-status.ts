/**
 * Raazi Hospital — Live Operational Status Business Logic Engine
 * 
 * Computes deterministic, real-time operational status for facilities and OPD clinics
 * based on Pakistan Standard Time (PKT, UTC+5).
 * Safe for both server-side rendering (SSR) and client-side live clocks.
 */

import { HOSPITAL_CONFIG, type FacilityOperationalConfig } from './hospital-config'

export interface HospitalOperationalStatus {
  // Current Pakistan Standard Time context
  pktDate: Date
  pktTimeString: string
  dayOfWeek: number // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  isSunday: boolean
  
  // Overall OPD (Outpatient Department) status
  isOpdOpen: boolean
  isClosingSoon: boolean // within 60 minutes of closing
  minutesUntilClose: number
  minutesUntilOpen: number
  
  // Localized human-readable status text
  statusBadgeEn: string
  statusBadgeUr: string
  statusDetailEn: string
  statusDetailUr: string
  
  // Emergency department is unconditionally 24/7
  emergencyActive: true
  emergencyContact: {
    display: string
    dialable: string
  }
}

export interface FacilityLiveStatus {
  facilityId: string
  facilityNameEn: string
  facilityNameUr: string
  isOpdOpen: boolean
  isEmergencyAvailable: boolean
  statusBadgeEn: string
  statusBadgeUr: string
  statusDetailEn: string
  statusDetailUr: string
  nextChangeTimeEn: string
  nextChangeTimeUr: string
}

/**
 * Converts any standard JavaScript Date to Pakistan Standard Time (PKT, UTC+5).
 */
export function getPakistanTime(baseDate: Date = new Date()): Date {
  const utcMs = baseDate.getTime() + baseDate.getTimezoneOffset() * 60000
  const pktOffsetMs = 5 * 60 * 60000 // UTC+5 hours
  return new Date(utcMs + pktOffsetMs)
}

/**
 * Format hours and minutes to 12-hour AM/PM string.
 */
function format12Hour(hour: number, minute: number, isUrdu = false): string {
  const periodEn = hour >= 12 ? 'PM' : 'AM'
  const periodUr = hour >= 12 ? 'شام' : 'صبح'
  const displayHour = hour % 12 === 0 ? 12 : hour % 12
  const minutePad = minute < 10 ? `0${minute}` : `${minute}`
  
  if (isUrdu) {
    // English numerals or Urdu numerals depending on context, formatted naturally:
    return `${periodUr} ${displayHour}:${minutePad}`
  }
  return `${displayHour}:${minutePad} ${periodEn}`
}

/**
 * Computes live operational status for the primary hospital and its OPD clinics.
 */
export function getHospitalOperationalStatus(now: Date = new Date()): HospitalOperationalStatus {
  const pkt = getPakistanTime(now)
  const day = pkt.getDay() // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const hour = pkt.getHours()
  const minute = pkt.getMinutes()
  const currentMinutes = hour * 60 + minute

  // Main Hospital OPD schedule: Mon–Sat, 8:00 AM (480 mins) to 10:00 PM (1320 mins) + Sunday Clinic
  const openMinutes = 8 * 60 // 08:00
  const closeMinutes = 22 * 60 // 22:00 (10:00 PM)
  const isWorkingDay = day >= 1 && day <= 6 // Mon through Sat
  const isWithinHours = currentMinutes >= openMinutes && currentMinutes < closeMinutes

  const isOpdOpen = isWorkingDay && isWithinHours
  const minutesUntilClose = isOpdOpen ? closeMinutes - currentMinutes : 0
  const isClosingSoon = isOpdOpen && minutesUntilClose <= 60

  let minutesUntilOpen = 0
  if (!isOpdOpen) {
    if (isWorkingDay && currentMinutes < openMinutes) {
      minutesUntilOpen = openMinutes - currentMinutes
    } else if (day === 6 && currentMinutes >= closeMinutes) {
      // Saturday after 10 PM -> Reopens Monday 8 AM
      const minsRemainingToday = 1440 - currentMinutes
      const sundayMins = 1440
      minutesUntilOpen = minsRemainingToday + sundayMins + openMinutes
    } else if (day === 0) {
      // Sunday -> Reopens Monday 8 AM
      const minsRemainingToday = 1440 - currentMinutes
      minutesUntilOpen = minsRemainingToday + openMinutes
    } else {
      // Mon-Fri after 10 PM -> Reopens next morning 8 AM
      const minsRemainingToday = 1440 - currentMinutes
      minutesUntilOpen = minsRemainingToday + openMinutes
    }
  }

  // Formatting strings
  const timeStr = format12Hour(hour, minute, false)
  let statusBadgeEn = 'OPD Open'
  let statusBadgeUr = 'او پی ڈی کھلی ہے'
  let statusDetailEn = 'OPD clinics active until 10:00 PM PKT'
  let statusDetailUr = 'او پی ڈی کلینک رات ۱۰ بجے تک فعال ہیں'

  if (isClosingSoon) {
    statusBadgeEn = `Closing Soon (${minutesUntilClose}m)`
    statusBadgeUr = `جلد بند ہو رہا ہے (${minutesUntilClose} منٹ)`
    statusDetailEn = `OPD clinics close at 10:00 PM PKT`
    statusDetailUr = `او پی ڈی رات ۱۰ بجے بند ہوگی`
  } else if (!isOpdOpen) {
    if (day === 0) {
      statusBadgeEn = 'Sunday Clinic Active'
      statusBadgeUr = 'اتوار کلینک فعال ہے'
      statusDetailEn = 'Regular OPD reopens Monday at 8:00 AM PKT'
      statusDetailUr = 'باقاعدہ او پی ڈی پیر صبح ۸ بجے دوبارہ کھلے گی'
    } else if (currentMinutes < openMinutes) {
      statusBadgeEn = 'OPD Opening Soon'
      statusBadgeUr = 'او پی ڈی جلد کھل رہی ہے'
      statusDetailEn = `OPD opens today at 8:00 AM PKT (in ${minutesUntilOpen}m)`
      statusDetailUr = `او پی ڈی آج صبح ۸ بجے کھلے گی`
    } else {
      const nextDayNameEn = day === 6 ? 'Monday' : 'tomorrow'
      const nextDayNameUr = day === 6 ? 'پیر' : 'کل'
      statusBadgeEn = 'OPD Closed for the Day'
      statusBadgeUr = 'او پی ڈی برائے دن بند ہے'
      statusDetailEn = `OPD reopens ${nextDayNameEn} at 8:00 AM PKT`
      statusDetailUr = `او پی ڈی ${nextDayNameUr} صبح ۸ بجے کھلے گی`
    }
  }

  return {
    pktDate: pkt,
    pktTimeString: timeStr,
    dayOfWeek: day,
    isSunday: day === 0,
    isOpdOpen,
    isClosingSoon,
    minutesUntilClose,
    minutesUntilOpen,
    statusBadgeEn,
    statusBadgeUr,
    statusDetailEn,
    statusDetailUr,
    emergencyActive: true,
    emergencyContact: {
      display: HOSPITAL_CONFIG.contacts.emergency.displayNumber,
      dialable: HOSPITAL_CONFIG.contacts.emergency.dialableNumber,
    },
  }
}

/**
 * Computes live operational status for any configured facility.
 */
export function getFacilityLiveStatus(facility: FacilityOperationalConfig, now: Date = new Date()): FacilityLiveStatus {
  const pkt = getPakistanTime(now)
  const day = pkt.getDay()
  const currentMinutes = pkt.getHours() * 60 + pkt.getMinutes()

  const { days, openHour, openMinute, closeHour, closeMinute } = facility.opdSchedule
  const openMins = openHour * 60 + openMinute
  const closeMins = closeHour * 60 + closeMinute

  const isScheduleDay = days.includes(day)
  const isOpenHours = currentMinutes >= openMins && currentMinutes < closeMins
  const isOpdOpen = isScheduleDay && isOpenHours

  const openTimeEn = format12Hour(openHour, openMinute, false)
  const closeTimeEn = format12Hour(closeHour, closeMinute, false)
  const openTimeUr = format12Hour(openHour, openMinute, true)
  const closeTimeUr = format12Hour(closeHour, closeMinute, true)

  let statusBadgeEn = 'Open Now'
  let statusBadgeUr = 'ابھی کھلا ہے'
  let statusDetailEn = `OPD open until ${closeTimeEn} PKT`
  let statusDetailUr = `او پی ڈی ${closeTimeUr} تک کھلی ہے`
  let nextChangeTimeEn = closeTimeEn
  let nextChangeTimeUr = closeTimeUr

  if (!isOpdOpen) {
    statusBadgeEn = 'OPD Closed'
    statusBadgeUr = 'او پی ڈی بند ہے'
    
    if (day === 0 && !days.includes(0)) {
      statusDetailEn = `Reopens Monday at ${openTimeEn} PKT`
      statusDetailUr = `پیر کو ${openTimeUr} دوبارہ کھلے گا`
      nextChangeTimeEn = `Mon ${openTimeEn}`
      nextChangeTimeUr = `پیر ${openTimeUr}`
    } else if (currentMinutes < openMins && isScheduleDay) {
      statusDetailEn = `Opens today at ${openTimeEn} PKT`
      statusDetailUr = `آج ${openTimeUr} کھلے گا`
      nextChangeTimeEn = openTimeEn
      nextChangeTimeUr = openTimeUr
    } else {
      const nextDayEn = day === 6 ? 'Monday' : 'tomorrow'
      const nextDayUr = day === 6 ? 'پیر' : 'کل'
      statusDetailEn = `Reopens ${nextDayEn} at ${openTimeEn} PKT`
      statusDetailUr = `${nextDayUr} ${openTimeUr} کھلے گا`
      nextChangeTimeEn = openTimeEn
      nextChangeTimeUr = openTimeUr
    }
  }

  return {
    facilityId: facility.id,
    facilityNameEn: facility.nameEn,
    facilityNameUr: facility.nameUr,
    isOpdOpen,
    isEmergencyAvailable: facility.emergencyAvailable,
    statusBadgeEn,
    statusBadgeUr,
    statusDetailEn,
    statusDetailUr,
    nextChangeTimeEn,
    nextChangeTimeUr,
  }
}
