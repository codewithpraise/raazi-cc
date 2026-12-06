const fs = require('fs');

const path = 'd:/raazi/raazi-platform/src/lib/appointments/schedule-sync.ts';
let code = fs.readFileSync(path, 'utf8');

// Fix imports
code = code.replace(
  `import { query, getClient } from './db'
import type { PoolClient } from 'pg'
import { clearCmsMemoryCache } from '@/lib/cms/cache'
import { revalidatePath, revalidateTag } from 'next/cache'`,
  `import { query } from './db'
import type { PoolClient } from 'pg'
import { clearCmsMemoryCache } from '@/lib/cms'`
);

// Fix doc query to join doctors_locales and departments_locales
const oldQuery = `  const docRes = await runner(
    \`SELECT d.id, d.title, d.slug, d.clinic_location_location_note, d.department_id,
            COALESCE(dl.name, dep.slug, 'Consultant OPD') as department_name
     FROM doctors d
     LEFT JOIN departments dep ON dep.id = d.department_id
     LEFT JOIN departments_locales dl ON dl._parent_id = dep.id AND dl._locale = 'en'
     WHERE d.id = $1\`,
    [doctorId]
  )`;

const newQuery = `  const docRes = await runner(
    \`SELECT d.id, d.title, d.slug, d.clinic_location_location_note, d.department_id,
            COALESCE(dl.name, d.slug, 'Doctor') as doctor_name,
            COALESCE(depl.name, dep.slug, 'Consultant OPD') as department_name
     FROM doctors d
     LEFT JOIN doctors_locales dl ON dl._parent_id = d.id AND dl._locale = 'en'
     LEFT JOIN departments dep ON dep.id = d.department_id
     LEFT JOIN departments_locales depl ON depl._parent_id = dep.id AND depl._locale = 'en'
     WHERE d.id = $1\`,
    [doctorId]
  )`;

code = code.replace(oldQuery, newQuery);

code = code.replace(
  `const doctorNameSnapshot = doctor.title || doctor.slug || \`Doctor #\${doctor.id}\``,
  `const doctorNameSnapshot = doctor.doctor_name || doctor.title || doctor.slug || \`Doctor #\${doctor.id}\``
);

fs.writeFileSync(path, code, 'utf8');
console.log('Successfully updated schedule-sync.ts with clean imports and queries');

