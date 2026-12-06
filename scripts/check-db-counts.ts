try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import { getPayload } from 'payload';
import config from '../src/payload/payload.config';

async function main() {
  const payload = await getPayload({ config });
  console.log('=== CMS DATABASE INVENTORY ===');
  for (const c of payload.config.collections) {
    try {
      const res = await payload.find({ collection: c.slug, limit: 1 });
      console.log(`[Collection] ${c.slug.padEnd(22)}: ${res.totalDocs} docs`);
    } catch (e: any) {
      console.log(`[Collection] ${c.slug.padEnd(22)}: ERROR: ${e.message}`);
    }
  }
  console.log('\n=== GLOBALS INVENTORY ===');
  for (const g of payload.config.globals) {
    try {
      const res = await payload.findGlobal({ slug: g.slug });
      console.log(`[Global]     ${g.slug.padEnd(22)}: ${res ? 'Populated' : 'Empty'}`);
    } catch (e: any) {
      console.log(`[Global]     ${g.slug.padEnd(22)}: ERROR: ${e.message}`);
    }
  }
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
