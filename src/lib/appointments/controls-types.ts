/**
 * Alkhidmat Raazi Hospital — Shared Appointment Controls & Receipt Config (Client + Server Safe)
 * Defaults honor confirmed hospital policy:
 *  - publicBookingState: 'enabled'
 *  - hideDepartmentStep: true  (Doctor-first 4-step flow right away; toggleable back to 5-step)
 *  - requireCnicForAdults: true (Guardian CNIC / B-Form accepted for minors)
 *  - requireAddress: false      (Optional online, validated if filled; toggleable to required)
 *  - defaultFeeLabel: 'Payable at Counter' (never fabricates unverified fee amounts)
 */

import { DEFAULT_PDF_RECEIPT_CONFIG, type PdfReceiptConfig } from './appointment-pdf'
import { DEFAULT_TOKEN_CONFIG, normalizeTokenConfig, type TokenConfig } from './buildings-types'

export interface AppointmentSectionToggles {
  showLiveScheduleTab: boolean
  showSavedConsultationsTab: boolean
  showEmergencyStrip: boolean
  showHowItWorks: boolean
  showSpecialtyDirectory: boolean
  showEmailField: boolean
  showMrnLookup: boolean
  showRequestorField: boolean
  showAddressField: boolean
  requireAddress: boolean
  requireCnicForAdults: boolean
  requireGuardianForAdults: boolean
  showPatientType: boolean
  showVitalsOnReceipt: boolean
  showUrduNoteOnReceipt: boolean
  showHomeServicesFooter: boolean
  receiptShowLeftLogo: boolean
  receiptShowRightLogo: boolean
}

export const DEFAULT_SECTION_TOGGLES: AppointmentSectionToggles = {
  showLiveScheduleTab: true,
  showSavedConsultationsTab: true,
  showEmergencyStrip: true,
  showHowItWorks: true,
  showSpecialtyDirectory: true,
  showEmailField: true,
  showMrnLookup: true,
  showRequestorField: true,
  showAddressField: true,
  requireAddress: false,
  requireCnicForAdults: true,
  requireGuardianForAdults: false,
  showPatientType: true,
  showVitalsOnReceipt: true,
  showUrduNoteOnReceipt: true,
  showHomeServicesFooter: true,
  receiptShowLeftLogo: true,
  receiptShowRightLogo: true,
}

export interface AppointmentSystemControls {
  publicBookingState: 'enabled' | 'paused'
  reason: string
  pauseHeadlineEn: string
  pauseHeadlineUr: string
  pauseReasonEn: string
  pauseReasonUr: string
  pauseReturnEta: string | null
  allowStaffWalkinWhenPaused: boolean
  hideDepartmentStep: boolean
  maintenanceBannerEnabled: boolean
  maintenanceBannerTextEn: string
  maintenanceBannerTextUr: string
  antiScamBannerEnabled: boolean
  slotHoldSeconds: number
  arrivalGraceMinutes: number
  maxAdvanceDays: number
  sectionToggles: AppointmentSectionToggles
  receiptConfig: PdfReceiptConfig
  tokenConfig: TokenConfig
  updatedAt: string | null
  updatedBy: string | null
}

export const DEFAULT_APPOINTMENT_CONTROLS: AppointmentSystemControls = {
  publicBookingState: 'enabled',
  reason: 'Online OPD appointment booking is active.',
  pauseHeadlineEn: 'Online Appointments Are Temporarily Unavailable',
  pauseHeadlineUr: 'آن لائن اپوائنٹمنٹس عارضی طور پر بند ہیں',
  pauseReasonEn:
    'Online appointment booking is paused for now. Please visit Alkhidmat Raazi Hospital OPD Reception Desk directly for consultation tokens, or call our UAN helpline for assistance.',
  pauseReasonUr:
    'آن لائن اپوائنٹمنٹ سسٹم عارضی طور پر دستیاب نہیں ہے۔ براہ کرم معائنہ اور ٹوکن کے لیے الخدمت رازی ہسپتال کے او پی ڈی استقبالیہ پر تشریف لائیں یا ہماری ہیلپ لائن پر کال کریں۔',
  pauseReturnEta: null,
  allowStaffWalkinWhenPaused: true,
  hideDepartmentStep: true,
  maintenanceBannerEnabled: false,
  maintenanceBannerTextEn: '',
  maintenanceBannerTextUr: '',
  antiScamBannerEnabled: true,
  slotHoldSeconds: 180,
  arrivalGraceMinutes: 15,
  maxAdvanceDays: 7,
  sectionToggles: { ...DEFAULT_SECTION_TOGGLES },
  receiptConfig: { ...DEFAULT_PDF_RECEIPT_CONFIG },
  tokenConfig: { ...DEFAULT_TOKEN_CONFIG, buildings: DEFAULT_TOKEN_CONFIG.buildings.map((b) => ({ ...b, departments: [...b.departments] })) },
  updatedAt: null,
  updatedBy: null,
}

export function normalizeAppointmentControls(raw: any): AppointmentSystemControls {
  const src = raw && typeof raw === 'object' ? raw : {}
  const st = src.sectionToggles && typeof src.sectionToggles === 'object' ? src.sectionToggles : {}
  const rc = src.receiptConfig && typeof src.receiptConfig === 'object' ? src.receiptConfig : {}

  const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback)
  const str = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : fallback)
  const optStr = (v: unknown, fallback: string | null) =>
    v === null || v === '' ? null : typeof v === 'string' ? v.trim() : fallback

  const sectionToggles: AppointmentSectionToggles = {
    showLiveScheduleTab: bool(st.showLiveScheduleTab, DEFAULT_SECTION_TOGGLES.showLiveScheduleTab),
    showSavedConsultationsTab: bool(st.showSavedConsultationsTab, DEFAULT_SECTION_TOGGLES.showSavedConsultationsTab),
    showEmergencyStrip: bool(st.showEmergencyStrip, DEFAULT_SECTION_TOGGLES.showEmergencyStrip),
    showHowItWorks: bool(st.showHowItWorks, DEFAULT_SECTION_TOGGLES.showHowItWorks),
    showSpecialtyDirectory: bool(st.showSpecialtyDirectory, DEFAULT_SECTION_TOGGLES.showSpecialtyDirectory),
    showEmailField: bool(st.showEmailField, DEFAULT_SECTION_TOGGLES.showEmailField),
    showMrnLookup: bool(st.showMrnLookup, DEFAULT_SECTION_TOGGLES.showMrnLookup),
    showRequestorField: bool(st.showRequestorField, DEFAULT_SECTION_TOGGLES.showRequestorField),
    showAddressField: bool(st.showAddressField, DEFAULT_SECTION_TOGGLES.showAddressField),
    requireAddress: bool(st.requireAddress, DEFAULT_SECTION_TOGGLES.requireAddress),
    requireCnicForAdults: bool(st.requireCnicForAdults, DEFAULT_SECTION_TOGGLES.requireCnicForAdults),
    requireGuardianForAdults: bool(st.requireGuardianForAdults, DEFAULT_SECTION_TOGGLES.requireGuardianForAdults),
    showPatientType: bool(st.showPatientType, DEFAULT_SECTION_TOGGLES.showPatientType),
    showVitalsOnReceipt: bool(st.showVitalsOnReceipt, DEFAULT_SECTION_TOGGLES.showVitalsOnReceipt),
    showUrduNoteOnReceipt: bool(st.showUrduNoteOnReceipt, DEFAULT_SECTION_TOGGLES.showUrduNoteOnReceipt),
    showHomeServicesFooter: bool(st.showHomeServicesFooter, DEFAULT_SECTION_TOGGLES.showHomeServicesFooter),
    receiptShowLeftLogo: bool(st.receiptShowLeftLogo, DEFAULT_SECTION_TOGGLES.receiptShowLeftLogo),
    receiptShowRightLogo: bool(st.receiptShowRightLogo, DEFAULT_SECTION_TOGGLES.receiptShowRightLogo),
  }

  const receiptConfig: PdfReceiptConfig = {
    hospitalName: str(rc.hospitalName, DEFAULT_PDF_RECEIPT_CONFIG.hospitalName),
    address: str(rc.address, DEFAULT_PDF_RECEIPT_CONFIG.address),
    websiteAndSocial: str(rc.websiteAndSocial, DEFAULT_PDF_RECEIPT_CONFIG.websiteAndSocial),
    uan: str(rc.uan, DEFAULT_PDF_RECEIPT_CONFIG.uan),
    urduNote: str(rc.urduNote, DEFAULT_PDF_RECEIPT_CONFIG.urduNote),
    homeSamplingHotline: str(rc.homeSamplingHotline, DEFAULT_PDF_RECEIPT_CONFIG.homeSamplingHotline),
    medicineDeliveryHotline: str(rc.medicineDeliveryHotline, DEFAULT_PDF_RECEIPT_CONFIG.medicineDeliveryHotline),
    defaultFeeLabel: str(rc.defaultFeeLabel, DEFAULT_PDF_RECEIPT_CONFIG.defaultFeeLabel),
    showLeftLogo: sectionToggles.receiptShowLeftLogo,
    showRightLogo: sectionToggles.receiptShowRightLogo,
    showVitals: sectionToggles.showVitalsOnReceipt,
    showUrduNote: sectionToggles.showUrduNoteOnReceipt,
    showHomeServicesFooter: sectionToggles.showHomeServicesFooter,
  }

  return {
    publicBookingState: src.publicBookingState === 'paused' ? 'paused' : 'enabled',
    reason: str(src.reason, DEFAULT_APPOINTMENT_CONTROLS.reason),
    pauseHeadlineEn: str(src.pauseHeadlineEn, DEFAULT_APPOINTMENT_CONTROLS.pauseHeadlineEn),
    pauseHeadlineUr: str(src.pauseHeadlineUr, DEFAULT_APPOINTMENT_CONTROLS.pauseHeadlineUr),
    pauseReasonEn: str(src.pauseReasonEn, DEFAULT_APPOINTMENT_CONTROLS.pauseReasonEn),
    pauseReasonUr: str(src.pauseReasonUr, DEFAULT_APPOINTMENT_CONTROLS.pauseReasonUr),
    pauseReturnEta: optStr(src.pauseReturnEta, null),
    allowStaffWalkinWhenPaused: bool(src.allowStaffWalkinWhenPaused, true),
    hideDepartmentStep: bool(src.hideDepartmentStep, DEFAULT_APPOINTMENT_CONTROLS.hideDepartmentStep),
    maintenanceBannerEnabled: bool(src.maintenanceBannerEnabled, false),
    maintenanceBannerTextEn: typeof src.maintenanceBannerTextEn === 'string' ? src.maintenanceBannerTextEn.trim() : '',
    maintenanceBannerTextUr: typeof src.maintenanceBannerTextUr === 'string' ? src.maintenanceBannerTextUr.trim() : '',
    antiScamBannerEnabled: bool(src.antiScamBannerEnabled, true),
    slotHoldSeconds:
      typeof src.slotHoldSeconds === 'number' && src.slotHoldSeconds >= 60 && src.slotHoldSeconds <= 600
        ? Math.round(src.slotHoldSeconds)
        : 180,
    arrivalGraceMinutes:
      typeof src.arrivalGraceMinutes === 'number' && src.arrivalGraceMinutes >= 5 && src.arrivalGraceMinutes <= 60
        ? Math.round(src.arrivalGraceMinutes)
        : 15,
    maxAdvanceDays:
      typeof src.maxAdvanceDays === 'number' && src.maxAdvanceDays >= 1 && src.maxAdvanceDays <= 30
        ? Math.round(src.maxAdvanceDays)
        : 7,
    sectionToggles,
    receiptConfig,
    tokenConfig: normalizeTokenConfig(src.tokenConfig),
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : null,
    updatedBy: typeof src.updatedBy === 'string' ? src.updatedBy : null,
  }
}

export interface BackupSnapshotSummary {
  id: string
  filename: string
  reason: string
  createdAt: string
  sizeBytes: number
  appointmentCount: number
  sha256: string
}

export interface AppointmentHealthStatus {
  healthy: boolean
  primaryOk: boolean
  vaultSynced: boolean
  checksumValid: boolean
  appointmentCount: number
  pendingCount: number
  confirmedCount: number
  backupCount: number
  lastBackupAt: string | null
  lastBackupAgeMinutes: number | null
  diskFreeMb: number | null
  neonConfigured?: boolean
  neonLastSyncAt?: string | null
  neonLastOk?: boolean | null
  r2Configured?: boolean
  r2Encrypted?: boolean
  r2LastSyncAt?: string | null
  r2LastKey?: string | null
  r2LastOk?: boolean | null
  r2LastError?: string | null
  checkedAt: string
  warnings: string[]
}
