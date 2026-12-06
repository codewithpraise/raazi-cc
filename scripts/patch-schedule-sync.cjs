const fs = require('fs');

const path = 'd:/raazi/raazi-platform/src/lib/appointments/schedule-sync.ts';
let code = fs.readFileSync(path, 'utf8');

// Replace the query in syncDoctorOpdScheduleToClinicSessions
code = code.replace(
  `  // 1. Fetch doctor details from CMS database
  const docRes = await runner(
    \`SELECT d.id, d.title, d.slug, d.appointment_note, d.department_id,
            dep.name as department_name
     FROM doctors d
     LEFT JOIN departments dep ON dep.id = d.department_id
     WHERE d.id = $1\`,
    [doctorId]
  )`,
  `  // 1. Fetch doctor details from CMS database
  const docRes = await runner(
    \`SELECT d.id, d.title, d.slug, d.clinic_location_location_note, d.department_id,
            COALESCE(dl.name, dep.slug, 'Consultant OPD') as department_name
     FROM doctors d
     LEFT JOIN departments dep ON dep.id = d.department_id
     LEFT JOIN departments_locales dl ON dl._parent_id = dep.id AND dl._locale = 'en'
     WHERE d.id = $1\`,
    [doctorId]
  )`
);

code = code.replace(
  `const roomNumber = doctor.appointment_note || 'Consultation Room'`,
  `const roomNumber = doctor.clinic_location_location_note || 'Consultation Room'`
);

fs.writeFileSync(path, code, 'utf8');
console.log('Successfully updated schedule-sync.ts query');

