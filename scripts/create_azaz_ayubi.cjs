const fs = require('fs');
const env = fs.readFileSync('d:/raazi/raazi-platform/.env.local', 'utf8');
env.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) process.env[match[1].trim()] = match[2].trim().replace(/^['"]|['"]$/g, '');
});

async function run() {
  const { getPayload } = await import('payload');
  const config = (await import('../src/payload/payload.config.ts')).default;
  const payload = await getPayload({ config });

  // Check if Dr Azaz Ayubi already exists
  const existing = await payload.find({
    collection: 'doctors',
    where: {
      or: [
        { slug: { equals: 'azaz-ayubi' } },
        { slug: { equals: 'dr-azaz-ayubi' } },
        { name: { contains: 'Azaz' } },
      ],
    },
    overrideAccess: true,
  });

  if (existing.docs.length > 0) {
    console.log('Already exists in Payload:', existing.docs[0]);
  } else {
    console.log('Creating Dr Azaz Ayubi in Payload...');
    const created = await payload.create({
      collection: 'doctors',
      data: {
        name: 'Dr Azaz Ayubi',
        title: 'Dr.',
        slug: 'azaz-ayubi',
        isActive: true,
        department: 8, // General & Laparoscopic Surgery
        opdSchedule: [
          {
            days: ['mon', 'tue', 'wed'],
            startTime: '08:00 AM',
            endTime: '02:00 PM',
            scheduleNote: 'ot_day',
            scheduleVerified: true,
          },
        ],
        appointmentNote: 'R-6',
      },
      overrideAccess: true,
    });
    console.log('Created Dr Azaz Ayubi with ID:', created.id);
  }
  process.exit(0);
}

run().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});

