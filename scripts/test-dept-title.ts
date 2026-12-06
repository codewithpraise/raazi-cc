try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import { getPayload } from 'payload';
import config from '../src/payload/payload.config';

async function main() {
  const payload = await getPayload({ config });
  const res = await payload.find({
    collection: 'departments',
    limit: 5,
  });
  console.log('Departments query with default locale:');
  for (const d of res.docs) {
    console.log({ id: d.id, name: d.name, slug: d.slug });
  }

  const docRes = await payload.find({
    collection: 'doctors',
    limit: 5,
    depth: 1,
  });
  console.log('\nDoctors query department field:');
  for (const doc of docRes.docs) {
    console.log({ id: doc.id, name: doc.name, department: doc.department });
  }

  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
