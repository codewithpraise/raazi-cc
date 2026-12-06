try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import { getPayload } from 'payload';
import config from '../src/payload/payload.config';

async function main() {
  const payload = await getPayload({ config });
  const users = await payload.find({ collection: 'admin-users', limit: 10 });
  console.log('Admin Users:');
  for (const u of users.docs) {
    console.log(`- ID: ${u.id}, Email: ${u.email}, Role: ${u.role}, Name: ${u.name}`);
  }
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
