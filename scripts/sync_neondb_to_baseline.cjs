const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const NEON_URI = (process.env.DATABASE_URI || '');

async function sync() {
  console.log('Connecting to Neon DB neondb...');
  const client = new Client({ connectionString: NEON_URI });
  await client.connect();

  // 1. Fetch all doctors
  const docQuery = `
    SELECT 
      d.id, 
      d.slug, 
      d.designation, 
      d.pmdc, 
      d.clinic_location_location_note as room, 
      d.is_active, 
      d._status,
      d.status_tags, 
      d.image_url, 
      d.card_image_url, 
      d.updated_at,
      d.department_id,
      COALESCE(dl_en.name, '') AS name,
      COALESCE(dl_ur.name, '') AS name_urdu,
      COALESCE(dl_en.appointment_note, d.clinic_location_location_note, '') AS appointment_note,
      COALESCE(depl.name, dep.slug, 'Consultant OPD') as department_name,
      dep.slug as department_slug
    FROM doctors d
    LEFT JOIN doctors_locales dl_en ON dl_en._parent_id = d.id AND dl_en._locale = 'en'
    LEFT JOIN doctors_locales dl_ur ON dl_ur._parent_id = d.id AND dl_ur._locale = 'ur'
    LEFT JOIN departments dep ON dep.id = d.department_id
    LEFT JOIN departments_locales depl ON depl._parent_id = dep.id AND depl._locale = 'en'
    ORDER BY d.id;
  `;
  const docRes = await client.query(docQuery);
  console.log(`Fetched ${docRes.rows.length} doctors from Neon DB.`);

  // 2. Fetch all OPD schedules
  const schedQuery = `
    SELECT 
      s._parent_id as doctor_id,
      s.id,
      s._order,
      s.start_time,
      s.end_time,
      s.schedule_note,
      s.schedule_verified,
      COALESCE(array_agg(sd.value ORDER BY sd."order") FILTER (WHERE sd.value IS NOT NULL), '{}') as days
    FROM doctors_opd_schedule s
    LEFT JOIN doctors_opd_schedule_days sd ON sd.parent_id = s.id
    GROUP BY s.id, s._parent_id, s._order, s.start_time, s.end_time, s.schedule_note, s.schedule_verified
    ORDER BY s._parent_id, s._order;
  `;
  const schedRes = await client.query(schedQuery);
  console.log(`Fetched ${schedRes.rows.length} schedule rows from Neon DB.`);

  // Map schedules by doctor_id
  const schedMap = new Map();
  for (const row of schedRes.rows) {
    const docId = Number(row.doctor_id);
    if (!schedMap.has(docId)) schedMap.set(docId, []);
    let days = row.days;
    if (typeof days === 'string') {
      const trimmed = days.trim().replace(/^\{|\}$/g, '');
      days = trimmed ? trimmed.split(',').map(s => s.trim()) : [];
    }
    schedMap.get(docId).push({
      id: row.id,
      days: Array.isArray(days) ? days : [],
      startTime: row.start_time || '',
      endTime: row.end_time || '',
      scheduleNote: row.schedule_note || '',
      scheduleVerified: Boolean(row.schedule_verified),
    });
  }

  // Load existing admin baseline as base template for metadata
  const adminBaselinePath = path.join(__dirname, '..', 'public', 'api', 'data', 'admin_doctors_baseline.json');
  let baselineData = { success: true, total: 0, doctors: [], departments: [], specialties: [] };
  if (fs.existsSync(adminBaselinePath)) {
    try { baselineData = JSON.parse(fs.readFileSync(adminBaselinePath, 'utf8')); } catch {}
  }

  const existingDocMap = new Map();
  for (const d of baselineData.doctors || []) {
    if (d.id) existingDocMap.set(Number(d.id), d);
  }

  // Build updated doctors list from Neon DB
  const updatedDoctors = [];
  for (const row of docRes.rows) {
    const id = Number(row.id);
    const existing = existingDocMap.get(id) || {};
    const schedules = schedMap.get(id) || existing.opdSchedule || [];

    let statusTags = [];
    if (row.status_tags) {
      try {
        const parsed = JSON.parse(row.status_tags);
        if (Array.isArray(parsed?.tags)) statusTags = parsed.tags;
        else if (Array.isArray(parsed)) statusTags = parsed;
      } catch {}
    } else if (existing.statusTags) {
      statusTags = existing.statusTags;
    }

    const docObj = {
      ...existing,
      id: id,
      slug: row.slug || existing.slug || `doctor-${id}`,
      name: row.name || existing.name || 'Specialist Doctor',
      nameUrdu: row.name_urdu || existing.nameUrdu || null,
      designation: row.designation || existing.designation || 'Consultant',
      pmdc: row.pmdc || existing.pmdc || '',
      room: row.room || existing.room || null,
      appointmentNote: row.appointment_note || existing.appointmentNote || '',
      isActive: row.is_active !== null ? Boolean(row.is_active) : (existing.isActive !== undefined ? existing.isActive : true),
      imageUrl: row.image_url || existing.imageUrl || null,
      cardImageUrl: row.card_image_url || existing.cardImageUrl || null,
      statusTags: statusTags,
      opdSchedule: schedules,
      updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : (existing.updatedAt || new Date().toISOString()),
    };

    if (row.department_id) {
      docObj.department = {
        id: Number(row.department_id),
        name: row.department_name || existing.department?.name || 'Consultant OPD',
        slug: row.department_slug || existing.department?.slug || 'opd',
      };
    }

    updatedDoctors.push(docObj);
  }

  baselineData.doctors = updatedDoctors;
  baselineData.total = updatedDoctors.length;

  // Write to both public/api/data and out/api/data
  const targets = [
    path.join(__dirname, '..', 'public', 'api', 'data', 'admin_doctors_baseline.json'),
    path.join(__dirname, '..', 'out', 'api', 'data', 'admin_doctors_baseline.json'),
  ];

  for (const t of targets) {
    fs.mkdirSync(path.dirname(t), { recursive: true });
    fs.writeFileSync(t, JSON.stringify(baselineData, null, 2), 'utf8');
    console.log(`Saved updated admin baseline to ${t}`);
  }

  await client.end();
  console.log('✅ Synchronization from Neon DB complete!');
}

sync().catch(console.error);
