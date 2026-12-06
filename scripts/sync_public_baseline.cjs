const fs = require('fs');
const path = require('path');

const adminBaselinePath = path.join(__dirname, '..', 'public', 'api', 'data', 'admin_doctors_baseline.json');
const publicBaselinePath = path.join(__dirname, '..', 'public', 'api', 'data', 'doctors_baseline.json');
const outPublicBaselinePath = path.join(__dirname, '..', 'out', 'api', 'data', 'doctors_baseline.json');

const adminData = JSON.parse(fs.readFileSync(adminBaselinePath, 'utf8'));
let existingPublic = [];
if (fs.existsSync(publicBaselinePath)) {
  try { existingPublic = JSON.parse(fs.readFileSync(publicBaselinePath, 'utf8')); } catch {}
}

const pubMap = new Map();
for (const p of existingPublic) {
  if (p.numericId) pubMap.set(Number(p.numericId), p);
  else if (p.id) pubMap.set(Number(p.id), p);
  if (p.slug) pubMap.set(p.slug.toLowerCase(), p);
}

const updatedPublic = [];
for (const d of adminData.doctors || []) {
  const existing = pubMap.get(Number(d.id)) || pubMap.get(d.slug?.toLowerCase()) || {};

  // Resolve timings from opdSchedule
  const days = [];
  const timings = [];
  for (const s of d.opdSchedule || []) {
    if (s.days && Array.isArray(s.days)) {
      for (const day of s.days) days.push(day.charAt(0).toUpperCase() + day.slice(1));
    }
    if (s.startTime && s.endTime) {
      const lbl = (s.scheduleNote && !s.scheduleNote.startsWith('Data Sheet') && !s.scheduleNote.startsWith('legacy') && s.scheduleNote !== 'approved')
        ? `${s.scheduleNote.trim()}: `
        : '';
      timings.push(`${lbl}${s.startTime} – ${s.endTime}`);
    }
  }

  const uniqueDays = Array.from(new Set(days));
  const uniqueTimings = Array.from(new Set(timings));

  const pubDoc = {
    ...existing,
    id: `doc-${d.slug}`,
    numericId: d.id,
    slug: d.slug,
    name: d.name,
    nameEn: d.name,
    nameUr: d.nameUrdu || existing.nameUr || null,
    displayName: d.name,
    displayNameUr: d.nameUrdu || existing.displayNameUr || null,
    designation: d.designation || existing.designation || 'Consultant',
    designationEn: d.designation || existing.designationEn || 'Consultant',
    designationUr: existing.designationUr || null,
    pmdc: d.pmdc || existing.pmdc || '',
    room: d.room || existing.room || null,
    appointmentNote: d.appointmentNote || existing.appointmentNote || '',
    department: d.department?.name || existing.department || 'Consultant OPD',
    departmentSlug: d.department?.slug || existing.departmentSlug || 'opd',
    isActive: d.isActive !== undefined ? d.isActive : true,
    imageUrl: d.imageUrl || existing.imageUrl || null,
    portraitUrl: d.imageUrl || existing.portraitUrl || null,
    hasImage: Boolean(d.imageUrl || existing.imageUrl),
    cardImageUrl: d.cardImageUrl || existing.cardImageUrl || null,
    statusTags: d.statusTags || [],
    opdSchedule: d.opdSchedule || [],
    days: uniqueDays.length > 0 ? uniqueDays.join(', ') : null,
    daysEn: uniqueDays.length > 0 ? uniqueDays.join(', ') : null,
    displayDays: uniqueDays.length > 0 ? uniqueDays.join(', ') : null,
    displayDaysEn: uniqueDays.length > 0 ? uniqueDays.join(', ') : null,
    timings: uniqueTimings.length > 0 ? uniqueTimings.join('; ') : null,
    timingsEn: uniqueTimings.length > 0 ? uniqueTimings.join('; ') : null,
    displayTimings: uniqueTimings.length > 0 ? uniqueTimings.join('; ') : null,
    displayTimingsEn: uniqueTimings.length > 0 ? uniqueTimings.join('; ') : null,
  };

  updatedPublic.push(pubDoc);
}

fs.writeFileSync(publicBaselinePath, JSON.stringify(updatedPublic, null, 2), 'utf8');
fs.writeFileSync(outPublicBaselinePath, JSON.stringify(updatedPublic, null, 2), 'utf8');
console.log(`Updated public baseline with ${updatedPublic.length} doctors.`);
