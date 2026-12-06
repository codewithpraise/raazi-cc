const fs = require('fs');

// 1. Patch portal schedule page
const portalPath = 'd:/raazi/raazi-platform/src/app/[locale]/portal/appointments/schedule/page.tsx';
let portalCode = fs.readFileSync(portalPath, 'utf8');

portalCode = portalCode.replace(
  `      const [res, docRes, adminDocRes] = await Promise.all([
        fetch('/api/appointments/staff/schedule', { headers: staffHeaders }),
        fetch('/api/appointments/doctors').then((r) => r.json()).catch(() => null),
        fetch('/api/admin/schedule/doctors', { headers: staffHeaders }).then((r) => r.json()).catch(() => null),
      ])`,
  `      const now = Date.now()
      const [res, docRes, adminDocRes] = await Promise.all([
        fetch(\`/api/appointments/staff/schedule?t=\${now}\`, { headers: staffHeaders, cache: 'no-store' }),
        fetch(\`/api/appointments/doctors?t=\${now}\`, { cache: 'no-store' }).then((r) => r.json()).catch(() => null),
        fetch(\`/api/admin/schedule/doctors?t=\${now}\`, { headers: staffHeaders, cache: 'no-store' }).then((r) => r.json()).catch(() => null),
      ])`
);
fs.writeFileSync(portalPath, portalCode, 'utf8');
console.log('Patched portal schedule page with no-store and timestamp');

// 2. Patch DoctorScheduleManager.tsx
const mgrPath = 'd:/raazi/raazi-platform/src/components/admin/DoctorScheduleManager.tsx';
let mgrCode = fs.readFileSync(mgrPath, 'utf8');

mgrCode = mgrCode.replace(
  `      const res = await fetch('/api/admin/schedule/doctors', {
        headers: getStaffAuthHeaders(),
      })`,
  `      const res = await fetch(\`/api/admin/schedule/doctors?t=\${Date.now()}\`, {
        headers: getStaffAuthHeaders(),
        cache: 'no-store',
      })`
);
fs.writeFileSync(mgrPath, mgrCode, 'utf8');
console.log('Patched DoctorScheduleManager with no-store and timestamp');

