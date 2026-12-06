const fs = require('fs');

// 1. Patch create/route.ts
const createPath = 'd:/raazi/raazi-platform/src/app/api/appointments/staff/schedule/create/route.ts';
let createCode = fs.readFileSync(createPath, 'utf8');

if (!createCode.includes('syncClinicSessionsToDoctorOpdSchedule')) {
  createCode = `import { syncClinicSessionsToDoctorOpdSchedule } from '@/lib/appointments/schedule-sync'\n` + createCode;
  createCode = createCode.replace(
    `clearCmsMemoryCache()`,
    `clearCmsMemoryCache()
    if (session && session.doctor_id) {
      try {
        await syncClinicSessionsToDoctorOpdSchedule(session.doctor_id)
      } catch (syncErr) {
        console.error('[Sync Error to CMS]:', syncErr)
      }
    }`
  );
  fs.writeFileSync(createPath, createCode, 'utf8');
  console.log('Patched schedule create route');
} else {
  console.log('Schedule create route already patched');
}

// 2. Patch approve/route.ts
const approvePath = 'd:/raazi/raazi-platform/src/app/api/appointments/staff/schedule/approve/route.ts';
let approveCode = fs.readFileSync(approvePath, 'utf8');

if (!approveCode.includes('syncClinicSessionsToDoctorOpdSchedule')) {
  approveCode = `import { syncClinicSessionsToDoctorOpdSchedule } from '@/lib/appointments/schedule-sync'\n` + approveCode;
  approveCode = approveCode.replace(
    `clearCmsMemoryCache()`,
    `clearCmsMemoryCache()
    if (result && result.session && result.session.doctor_id) {
      try {
        await syncClinicSessionsToDoctorOpdSchedule(result.session.doctor_id)
      } catch (syncErr) {
        console.error('[Sync Error to CMS]:', syncErr)
      }
    }`
  );
  fs.writeFileSync(approvePath, approveCode, 'utf8');
  console.log('Patched schedule approve route');
} else {
  console.log('Schedule approve route already patched');
}

