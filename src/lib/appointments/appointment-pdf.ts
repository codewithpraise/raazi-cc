/**
 * Al-Khidmat Raazi Hospital — Offline-Safe Appointments PDF & CSV Generator
 * Builds:
 *  1. Roster Manifest PDF (Pending / Confirmed / All Active / Custom Selection)
 *  2. Full Printable Hospital Receipt / Token Slips PDF (2 Half-A4 slips per A4 page)
 *  3. Safe formula-neutralized CSV reconciliation export
 * Uses jsPDF client-side with zero server PDF binary dependencies (100% cPanel compatible).
 */

import jsPDF from 'jspdf'
import QRCode from 'qrcode'

export interface PdfReceiptConfig {
  hospitalName: string
  address: string
  websiteAndSocial: string
  uan: string
  urduNote: string
  homeSamplingHotline: string
  medicineDeliveryHotline: string
  defaultFeeLabel: string
  showLeftLogo: boolean
  showRightLogo: boolean
  showVitals: boolean
  showUrduNote: boolean
  showHomeServicesFooter: boolean
}

export const DEFAULT_PDF_RECEIPT_CONFIG: PdfReceiptConfig = {
  hospitalName: 'Al-Khidmat Raazi Hospital Rawalpindi',
  address: '24 B-1, Satellite Town, Rawalpindi',
  websiteAndSocial: 'www.alkhidmatraazi.com | Fb: AlkhidmatRaazi',
  uan: 'UAN: 051-111 122 333',
  urduNote: 'اس نسخے پر تجویز کردہ ٹیسٹ سات دن کے اندر اسی پرچی پر دکھائے جا سکتے ہیں۔',
  homeSamplingHotline: '0301-110 66 66',
  medicineDeliveryHotline: '0301-110 66 66',
  defaultFeeLabel: 'Payable at Counter',
  showLeftLogo: true,
  showRightLogo: true,
  showVitals: true,
  showUrduNote: true,
  showHomeServicesFooter: true,
}

export interface PdfAppointmentRecord {
  public_reference: string
  token_number?: string
  receipt_number?: string | null
  mr_number?: string | null
  visit_number?: string | null
  patient_title?: string | null
  patient_name: string
  guardian_relation?: string | null
  guardian_name?: string | null
  age_display?: string | null
  gender?: string | null
  cnic?: string | null
  patient_phone_e164?: string
  patient_phone?: string
  patient_type?: string | null
  address?: string | null
  department_name_snapshot?: string
  department_name?: string
  doctor_name_snapshot?: string
  doctor_name?: string
  room_number?: string | null
  building_code?: string | null
  building_name?: string | null
  appointment_date: string
  start_time: string
  status: string
  fee_display?: string | null
  booking_source?: string
  created_by_user?: string | null
  operational_notes?: string | null
}

async function loadImageAsDataUrl(src: string): Promise<string | null> {
  if (typeof window === 'undefined') return null
  try {
    const res = await fetch(src)
    if (!res.ok) return null
    const blob = await res.blob()
    return await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(String(reader.result || ''))
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

/** Renders RTL Urdu text cleanly via HTML Canvas so jsPDF embeds shaped Nastaliq/Naskh glyphs. */
function renderUrduLineToDataUrl(text: string): { dataUrl: string; widthMm: number; heightMm: number } | null {
  if (typeof document === 'undefined' || !text.trim()) return null
  try {
    const canvas = document.createElement('canvas')
    const scale = 3
    const logicalW = 540
    const logicalH = 38
    canvas.width = logicalW * scale
    canvas.height = logicalH * scale
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.scale(scale, scale)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, logicalW, logicalH)
    ctx.fillStyle = '#111111'
    ctx.direction = 'rtl'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.font = '600 18px "Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", "Segoe UI", Tahoma, Arial, sans-serif'
    ctx.fillText(text, logicalW - 6, logicalH / 2 + 1)
    return {
      dataUrl: canvas.toDataURL('image/png'),
      widthMm: 98,
      heightMm: 7,
    }
  } catch {
    return null
  }
}

function fmtTime(iso: string): string {
  try {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return iso || ''
    return d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Karachi',
    })
  } catch {
    return iso || ''
  }
}

function safeStr(val: unknown, fallback = ''): string {
  if (val === null || val === undefined) return fallback
  const s = String(val).trim()
  return s || fallback
}

function formatStatusLabel(st: string): string {
  return st.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatReceiptDateTime(appt: PdfAppointmentRecord): string {
  const dt = appt.appointment_date || ''
  const tm = fmtTime(appt.start_time)
  return tm ? `${dt}, ${tm}` : dt
}

function drawReceiptSlipOnDoc(
  doc: jsPDF,
  appt: PdfAppointmentRecord,
  cfg: PdfReceiptConfig,
  topY: number,
  leftLogoData: string | null,
  rightLogoData: string | null,
  qrData: string | null,
  urduImg: { dataUrl: string; widthMm: number; heightMm: number } | null
) {
  const marginX = 10
  const pageW = 210
  const contentW = pageW - marginX * 2
  const slipH = 136

  // Outer light frame
  doc.setDrawColor(190, 196, 204)
  doc.setLineWidth(0.3)
  doc.rect(marginX, topY, contentW, slipH)

  // Header Logos & Hospital Title
  if (cfg.showLeftLogo && leftLogoData) {
    try {
      doc.addImage(leftLogoData, 'PNG', marginX + 4, topY + 3.5, 19, 19)
    } catch {}
  }
  if (cfg.showRightLogo && rightLogoData) {
    try {
      doc.addImage(rightLogoData, 'PNG', pageW - marginX - 23, topY + 3.5, 19, 19)
    } catch {}
  }

  doc.setTextColor(17, 17, 17)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13.5)
  doc.text(cfg.hospitalName, pageW / 2, topY + 9, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.text(cfg.address, pageW / 2, topY + 14.5, { align: 'center' })
  doc.text(cfg.websiteAndSocial, pageW / 2, topY + 18.5, { align: 'center' })
  doc.text(cfg.uan, pageW / 2, topY + 22.5, { align: 'center' })

  // Token # Strip (never print a fake Token # for pending/expired/unissued requests)
  const isIssued = Boolean(appt.token_number) && !['pending_confirmation', 'expired', 'rejected', 'cancelled_by_patient', 'cancelled_by_staff'].includes(appt.status)
  const stripY = topY + 29
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(isIssued ? 13 : 10.5)
  doc.text(isIssued ? `Token # : ${safeStr(appt.token_number)}` : `Ref : ${appt.public_reference} (${formatStatusLabel(appt.status)})`, marginX + 4, stripY)
  doc.setFontSize(10.5)
  doc.text(isIssued ? 'Hospital Receipt' : 'Booking Request (Unconfirmed)', pageW / 2 - 4, stripY, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  doc.text(`Receipt # : ${isIssued ? safeStr(appt.receipt_number, appt.public_reference) : 'Pending'}`, pageW / 2 + 30, stripY, { align: 'center' })
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.text(`Fee : ${safeStr(appt.fee_display, cfg.defaultFeeLabel)}`, pageW - marginX - 4, stripY, { align: 'right' })

  // Horizontal divider under Token Strip
  doc.setDrawColor(24, 24, 27)
  doc.setLineWidth(0.5)
  doc.line(marginX + 3, stripY + 2.5, pageW - marginX - 3, stripY + 2.5)

  // Patient & Clinical 2-Column Metadata Grid
  const gTop = stripY + 8
  const rowH = 5.4
  const colL = marginX + 4
  const colLV = marginX + 31
  const colR = marginX + 112
  const colRV = marginX + 137

  const pNameDisplay = [
    safeStr(appt.patient_title),
    safeStr(appt.patient_name),
    appt.guardian_name ? `${safeStr(appt.guardian_relation, 'S/O')} ${safeStr(appt.guardian_name)}` : '',
  ]
    .filter(Boolean)
    .join(' ')

  const leftRows: Array<[string, string, boolean?]> = [
    ['Patient Name', pNameDisplay, true],
    ['Age', `${safeStr(appt.age_display, '—')}   Gender : ${safeStr(appt.gender, '—')}`],
    ['Date time', formatReceiptDateTime(appt)],
    ['Mobile #', safeStr(appt.patient_phone_e164 || appt.patient_phone, '—')],
    ['Patient Type', safeStr(appt.patient_type, 'General')],
    ['Address', safeStr(appt.address, '')],
  ]

  const rightRows: Array<[string, string, boolean?]> = [
    ['MR #', safeStr(appt.mr_number, 'New Patient')],
    ['Visit #', safeStr(appt.visit_number, appt.public_reference)],
    ['CNIC #', safeStr(appt.cnic, '—')],
    ['Department', safeStr(appt.department_name_snapshot || appt.department_name, '—')],
    ['Consultant', safeStr(appt.doctor_name_snapshot || appt.doctor_name, '—'), true],
    ['Room #', [safeStr(appt.building_code), safeStr(appt.room_number)].filter(Boolean).join(' · ') || '—'],
  ]

  leftRows.forEach(([k, v, bold], i) => {
    const y = gTop + i * rowH
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.2)
    doc.text(k, colL, y)
    doc.text(':', colLV - 2.5, y)
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    const clipped = doc.splitTextToSize(v, 76)[0] || ''
    doc.text(clipped, colLV, y)
  })

  rightRows.forEach(([k, v, bold], i) => {
    const y = gTop + i * rowH
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.2)
    doc.text(k, colR, y)
    doc.text(':', colRV - 2.5, y)
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    const clipped = doc.splitTextToSize(v, 58)[0] || ''
    doc.text(clipped, colRV, y)
  })

  // Divider under Metadata Grid
  const div2Y = gTop + leftRows.length * rowH - 1.5
  doc.setDrawColor(24, 24, 27)
  doc.setLineWidth(0.5)
  doc.line(marginX + 3, div2Y, pageW - marginX - 3, div2Y)

  // Vitals / Reception writable area + QR Code
  const vTop = div2Y + 6.5
  if (cfg.showVitals) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.text('Time   :', colL, vTop)
    doc.text('VCO   :', colL, vTop + 7)
    doc.setLineWidth(0.45)
    doc.rect(colL + 16, vTop + 3.8, 3.6, 3.6)

    doc.text('Pulse   : _______________', colL, vTop + 17)
    doc.text('BP       : ______ / ______', colL, vTop + 23.5)
    doc.text('Temp   : _______________', colL, vTop + 30)
    doc.text('Weight : _______________', colL, vTop + 36.5)
  }

  if (qrData) {
    try {
      doc.addImage(qrData, 'PNG', pageW - marginX - 27, vTop + 1, 21, 21)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6.5)
      doc.text(appt.public_reference, pageW - marginX - 16.5, vTop + 25.2, { align: 'center' })
    } catch {}
  }

  // Footer: Urdu 7-day note + Signature / Stamp dashed lines
  const sigY = topY + slipH - 18
  if (cfg.showUrduNote && urduImg) {
    try {
      doc.addImage(urduImg.dataUrl, 'PNG', marginX + 4, sigY - 5, urduImg.widthMm, urduImg.heightMm)
    } catch {}
  }

  doc.setDrawColor(40, 40, 40)
  doc.setLineWidth(0.35)
  doc.setLineDashPattern([1.5, 1.2], 0)
  doc.line(marginX + 106, sigY - 2.5, marginX + 144, sigY - 2.5)
  doc.line(marginX + 150, sigY - 2.5, pageW - marginX - 4, sigY - 2.5)
  doc.setLineDashPattern([], 0)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.6)
  doc.text("Doctor's signature", marginX + 106, sigY + 1.5)
  doc.text('Stamp', marginX + 150, sigY + 1.5)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.8)
  doc.text(`User : ${safeStr(appt.created_by_user, 'Online Booking Portal')}`, marginX + 4, sigY + 7)

  if (cfg.showHomeServicesFooter) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.2)
    doc.text(`For Home Sampling: ${cfg.homeSamplingHotline}`, marginX + 4, sigY + 13)
    doc.text(`For Medicine Home Delivery: ${cfg.medicineDeliveryHotline}`, pageW - marginX - 4, sigY + 13, { align: 'right' })
  }

  doc.setDrawColor(24, 24, 27)
  doc.setLineWidth(0.5)
  doc.line(marginX + 3, topY + slipH - 2, pageW - marginX - 3, topY + slipH - 2)
}

export async function exportHospitalReceiptSlipsPdf(
  appointments: PdfAppointmentRecord[],
  receiptConfig: Partial<PdfReceiptConfig> = {},
  filename = `raazi-opd-slips-${new Date().toISOString().slice(0, 10)}.pdf`
): Promise<void> {
  if (!appointments.length) return
  const cfg: PdfReceiptConfig = { ...DEFAULT_PDF_RECEIPT_CONFIG, ...receiptConfig }
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const [leftLogo, rightLogo] = await Promise.all([
    cfg.showLeftLogo ? loadImageAsDataUrl('/media/branding/alkhidmat-raazi-hospital-logo.png') : Promise.resolve(null),
    cfg.showRightLogo ? loadImageAsDataUrl('/media/branding/alkhidmat-foundation-logo.png') : Promise.resolve(null),
  ])
  const urduImg = cfg.showUrduNote ? renderUrduLineToDataUrl(cfg.urduNote) : null

  for (let i = 0; i < appointments.length; i++) {
    const appt = appointments[i]!
    const slotOnPage = i % 2
    if (i > 0 && slotOnPage === 0) doc.addPage()

    let qrData: string | null = null
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://alkhidmatraazi.com'
      qrData = await QRCode.toDataURL(`${origin}/clinical-reception-portal?scanRef=${encodeURIComponent(appt.public_reference)}`, {
        width: 140,
        margin: 1,
      })
    } catch {}

    const topY = slotOnPage === 0 ? 8 : 152
    if (slotOnPage === 1) {
      doc.setDrawColor(160, 160, 160)
      doc.setLineDashPattern([2, 2], 0)
      doc.line(10, 148, 200, 148)
      doc.setLineDashPattern([], 0)
    }
    drawReceiptSlipOnDoc(doc, appt, cfg, topY, leftLogo, rightLogo, qrData, urduImg)
  }

  doc.save(filename)
}

export interface ManifestPdfOptions {
  title: string
  subtitle?: string
  operatorName?: string
  dateLabel?: string
  filename?: string
  receiptConfig?: Partial<PdfReceiptConfig>
  includeIndividualSlips?: boolean
}

export async function exportAppointmentsManifestPdf(
  appointments: PdfAppointmentRecord[],
  options: ManifestPdfOptions
): Promise<void> {
  const cfg: PdfReceiptConfig = { ...DEFAULT_PDF_RECEIPT_CONFIG, ...(options.receiptConfig || {}) }
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const pageW = 297
  const pageH = 210
  const margin = 12

  const pktNow = new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' })

  const counts = {
    total: appointments.length,
    pending: 0,
    confirmed: 0,
    checkedIn: 0,
    completed: 0,
    other: 0,
  }
  for (const a of appointments) {
    if (a.status === 'pending_confirmation') counts.pending++
    else if (a.status === 'confirmed') counts.confirmed++
    else if (a.status === 'checked_in' || a.status === 'in_consultation') counts.checkedIn++
    else if (a.status === 'completed') counts.completed++
    else counts.other++
  }

  const drawHeader = (pageNum: number) => {
    doc.setFillColor(11, 79, 158) // #0B4F9E clinical navy
    doc.rect(0, 0, pageW, 21, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.text(cfg.hospitalName, margin, 9)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.text(`${options.title}${options.dateLabel ? `  ·  ${options.dateLabel}` : ''}`, margin, 15)
    doc.text(`Generated: ${pktNow} PKT  ·  Operator: ${safeStr(options.operatorName, 'Staff')}  ·  Page ${pageNum}`, pageW - margin, 9, { align: 'right' })
    doc.text(`${cfg.address}  ·  ${cfg.uan}`, pageW - margin, 15, { align: 'right' })
  }

  let pageNum = 1
  drawHeader(pageNum)

  // KPI summary bar (hairline rule divided, no heavy boxes)
  doc.setTextColor(18, 18, 21)
  doc.setFontSize(8.5)
  const kpiY = 29
  const kpis = [
    ['TOTAL', String(counts.total)],
    ['PENDING', String(counts.pending)],
    ['CONFIRMED', String(counts.confirmed)],
    ['CHECKED-IN', String(counts.checkedIn)],
    ['COMPLETED', String(counts.completed)],
    ['OTHER', String(counts.other)],
  ]
  kpis.forEach(([lbl, val], idx) => {
    const x = margin + idx * 44
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 116, 139)
    doc.setFontSize(6.8)
    doc.text(lbl!, x, kpiY - 2)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(18, 18, 21)
    doc.setFontSize(11.5)
    doc.text(val!, x, kpiY + 3.2)
    if (idx < kpis.length - 1) {
      doc.setDrawColor(226, 232, 240)
      doc.line(x + 36, kpiY - 4, x + 36, kpiY + 4)
    }
  })

  // Table columns (total ~273mm)
  const cols: Array<{ header: string; width: number }> = [
    { header: 'Token / Ref', width: 32 },
    { header: 'Date & Time', width: 29 },
    { header: 'Patient & Guardian', width: 46 },
    { header: 'Age / Sex', width: 24 },
    { header: 'CNIC / MR#', width: 31 },
    { header: 'Mobile #', width: 26 },
    { header: 'Type', width: 19 },
    { header: 'Consultant & Dept', width: 37 },
    { header: 'Room / Status', width: 29 },
  ]

  let y = 39
  const drawTableHeader = () => {
    doc.setFillColor(241, 245, 249)
    doc.rect(margin, y, pageW - margin * 2, 7.5, 'F')
    doc.setDrawColor(203, 213, 225)
    doc.line(margin, y + 7.5, pageW - margin, y + 7.5)
    doc.setTextColor(15, 23, 42)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7)
    let cx = margin + 1.5
    for (const col of cols) {
      doc.text(col.header, cx, y + 5)
      cx += col.width
    }
    y += 8
  }

  drawTableHeader()

  if (appointments.length === 0) {
    doc.setFont('helvetica', 'italic')
    doc.setFontSize(9.5)
    doc.setTextColor(100, 116, 139)
    doc.text('No appointments matched the selected filter criteria.', margin + 2, y + 10)
  } else {
    for (let i = 0; i < appointments.length; i++) {
      const a = appointments[i]!
      if (y > pageH - 18) {
        doc.addPage()
        pageNum++
        drawHeader(pageNum)
        y = 28
        drawTableHeader()
      }

      if (i % 2 === 1) {
        doc.setFillColor(248, 250, 252)
        doc.rect(margin, y, pageW - margin * 2, 10.5, 'F')
      }

      const cells: Array<[string, string]> = [
        [safeStr(a.token_number, a.public_reference), safeStr(a.receipt_number, a.public_reference)],
        [a.appointment_date || '', fmtTime(a.start_time)],
        [
          `${safeStr(a.patient_title)} ${safeStr(a.patient_name)}`.trim(),
          a.guardian_name ? `${safeStr(a.guardian_relation, 'S/O')} ${a.guardian_name}` : safeStr(a.address, ''),
        ],
        [safeStr(a.age_display, '—'), safeStr(a.gender, '—')],
        [safeStr(a.cnic, '—'), safeStr(a.mr_number, 'New Patient')],
        [safeStr(a.patient_phone_e164 || a.patient_phone, '—'), safeStr(a.fee_display, 'Counter')],
        [safeStr(a.patient_type, 'General'), safeStr(a.booking_source, '').replace(/_/g, ' ')],
        [safeStr(a.doctor_name_snapshot || a.doctor_name, '—'), safeStr(a.department_name_snapshot || a.department_name, '—')],
        [safeStr(a.room_number, 'OPD'), formatStatusLabel(a.status)],
      ]

      let cx = margin + 1.5
      cells.forEach(([line1, line2], cIdx) => {
        const w = cols[cIdx]!.width - 2.5
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(6.9)
        doc.setTextColor(15, 23, 42)
        doc.text(doc.splitTextToSize(line1, w)[0] || '', cx, y + 4.2)
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(6.2)
        doc.setTextColor(71, 85, 105)
        doc.text(doc.splitTextToSize(line2, w)[0] || '', cx, y + 8.1)
        cx += cols[cIdx]!.width
      })

      doc.setDrawColor(226, 232, 240)
      doc.setLineWidth(0.2)
      doc.line(margin, y + 10.5, pageW - margin, y + 10.5)
      y += 10.5
    }
  }

  // Footer
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(6.8)
  doc.setTextColor(100, 116, 139)
  doc.text('Confidential Hospital Operational Record — Store securely for offline OPD continuity.', margin, pageH - 6)

  const outFile = options.filename || `raazi-appointments-manifest-${new Date().toISOString().slice(0, 10)}.pdf`
  doc.save(outFile)

  if (options.includeIndividualSlips && appointments.length > 0) {
    await exportHospitalReceiptSlipsPdf(
      appointments,
      cfg,
      outFile.replace(/\.pdf$/i, '-slips.pdf')
    )
  }
}

/** Prevents spreadsheet CSV formula injection (CWE-1236). */
function csvCell(val: unknown): string {
  const s = safeStr(val)
  const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
  return `"${neutralized.replace(/"/g, '""')}"`
}

export function exportAppointmentsCsv(appointments: PdfAppointmentRecord[], filename?: string): void {
  const headers = [
    'Token #',
    'Receipt #',
    'Public Reference',
    'MR #',
    'Visit #',
    'Date',
    'Start Time',
    'Title',
    'Patient Name',
    'Relation',
    'Guardian Name',
    'Age (Y M D)',
    'Gender',
    'CNIC #',
    'Mobile #',
    'Patient Type',
    'Address',
    'Department',
    'Consultant',
    'Room #',
    'Fee',
    'Status',
    'Source',
    'Operator',
    'Notes',
  ]
  const rows = appointments.map((a) =>
    [
      a.token_number || a.public_reference,
      a.receipt_number || '',
      a.public_reference,
      a.mr_number || '',
      a.visit_number || '',
      a.appointment_date,
      fmtTime(a.start_time),
      a.patient_title || '',
      a.patient_name,
      a.guardian_relation || '',
      a.guardian_name || '',
      a.age_display || '',
      a.gender || '',
      a.cnic || '',
      a.patient_phone_e164 || a.patient_phone || '',
      a.patient_type || 'General',
      a.address || '',
      a.department_name_snapshot || a.department_name || '',
      a.doctor_name_snapshot || a.doctor_name || '',
      a.room_number || '',
      a.fee_display || 'Payable at Counter',
      a.status,
      a.booking_source || '',
      a.created_by_user || '',
      a.operational_notes || '',
    ]
      .map(csvCell)
      .join(',')
  )
  const csv = '\uFEFF' + [headers.map(csvCell).join(','), ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename || `raazi-appointments-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
