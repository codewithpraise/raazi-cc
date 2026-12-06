const fs = require('fs');

const path = 'd:/raazi/raazi-platform/src/app/api/admin/schedule/batch-save/route.ts';
let code = fs.readFileSync(path, 'utf8');

if (!code.includes('syncDoctorOpdScheduleToClinicSessions')) {
  code = `import { syncDoctorOpdScheduleToClinicSessions } from '@/lib/appointments/schedule-sync'\n` + code;
  code = code.replace(
    `updatedIds.push(item.id)`,
    `updatedIds.push(item.id)
        try {
          await syncDoctorOpdScheduleToClinicSessions(item.id)
        } catch (syncErr) {
          console.error('[Sync Error to clinic_sessions]:', syncErr)
        }`
  );
  fs.writeFileSync(path, code, 'utf8');
  console.log('Successfully patched batch-save route with schedule sync');
} else {
  console.log('Already patched');
}

