const fs = require('fs');
const path = require('path');

const adminPath = path.join(__dirname, '..', 'public', 'api', 'data', 'admin_doctors_baseline.json');
const overridesPath = path.join(__dirname, '..', 'public', 'api', 'data', 'doctor_overrides.json');
const vaultPath = path.join(__dirname, '..', 'public', 'api', 'data', '.permanent_vault_overrides.json');
const outOverridesPath = path.join(__dirname, '..', 'out', 'api', 'data', 'doctor_overrides.json');
const outVaultPath = path.join(__dirname, '..', 'out', 'api', 'data', '.permanent_vault_overrides.json');

const adminData = JSON.parse(fs.readFileSync(adminPath, 'utf8'));

let currentOverrides = {};
if (fs.existsSync(overridesPath)) {
  try { currentOverrides = JSON.parse(fs.readFileSync(overridesPath, 'utf8')); } catch {}
}

const nowIso = new Date().toISOString();

// Ensure all inactive doctors from admin baseline are locked in overrides
for (const d of adminData.doctors || []) {
  if (d.isActive === false) {
    const idStr = String(d.id);
    const slugStr = d.slug ? d.slug.toLowerCase() : '';
    const rec = {
      id: d.id,
      slug: d.slug,
      isActive: false,
      updatedAt: currentOverrides[idStr]?.updatedAt || nowIso
    };
    currentOverrides[idStr] = rec;
    if (slugStr) currentOverrides[slugStr] = rec;
  }
}

// Ensure special multi-slot doctors (Dr. Hidayat Ullah, Dr. Misbah Asghar, Dr. Azaz Ayubi) are in overrides
const specialDocs = adminData.doctors.filter(d => 
  d.id === 107 || d.id === 11 || d.id === 160 || 
  (d.slug && (d.slug.includes('hidayat') || d.slug.includes('misbah-asghar') || d.slug.includes('azaz')))
);

for (const d of specialDocs) {
  const idStr = String(d.id);
  const slugStr = d.slug ? d.slug.toLowerCase() : '';
  const rec = {
    id: d.id,
    slug: d.slug,
    name: d.name,
    nameUrdu: d.nameUrdu,
    isActive: d.isActive !== false,
    opdSchedule: d.opdSchedule || [],
    statusTags: d.statusTags || [],
    updatedAt: nowIso
  };
  currentOverrides[idStr] = rec;
  if (slugStr) currentOverrides[slugStr] = rec;
}

const serialized = JSON.stringify(currentOverrides, null, 2);

fs.writeFileSync(overridesPath, serialized, 'utf8');
fs.writeFileSync(vaultPath, serialized, 'utf8');
fs.writeFileSync(outOverridesPath, serialized, 'utf8');
fs.writeFileSync(outVaultPath, serialized, 'utf8');

console.log(`Saved ${Object.keys(currentOverrides).length} overrides & permanent vault entries.`);
