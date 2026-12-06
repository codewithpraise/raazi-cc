const fs = require('fs');

const approvePath = 'd:/raazi/raazi-platform/src/app/api/appointments/staff/schedule/approve/route.ts';
let code = fs.readFileSync(approvePath, 'utf8');

const target = `    const result = await approveScheduleRevision(parseInt(revisionId, 10), staff, notes)
    clearCmsMemoryCache()
    if (result && result.session && result.session.doctor_id) {
      try {
        await syncClinicSessionsToDoctorOpdSchedule(result.session.doctor_id)
      } catch (syncErr) {
        console.error('[Sync Error to CMS]:', syncErr)
      }
    }`;

const replacement = `    const revIdNum = parseInt(revisionId, 10)
    const sessionRes = await query('SELECT doctor_id FROM clinic_sessions WHERE id = $1', [revIdNum])
    const doctorId = sessionRes.rows[0]?.doctor_id

    const result = await approveScheduleRevision(revIdNum, staff, notes)
    clearCmsMemoryCache()
    if (doctorId) {
      try {
        await syncClinicSessionsToDoctorOpdSchedule(doctorId)
      } catch (syncErr) {
        console.error('[Sync Error to CMS]:', syncErr)
      }
    }`;

code = code.replace(target, replacement);

if (!code.includes("import { query } from '@/lib/appointments/db'")) {
  code = `import { query } from '@/lib/appointments/db'\n` + code;
}

fs.writeFileSync(approvePath, code, 'utf8');
console.log('Successfully fixed approve route type error');

