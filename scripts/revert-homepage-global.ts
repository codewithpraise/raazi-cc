import { getPayload } from 'payload'
import config from '../src/payload/payload.config'

async function revertHomepage() {
  const payload = await getPayload({ config })
  
  console.log('Reverting homepage global to authentic Mission and Vision...')
  
  await payload.updateGlobal({
    slug: 'homepage',
    locale: 'en',
    data: {
      welcomeBadge: 'Welcome to Alkhidmat Raazi Hospital Rawalpindi',
      heroHeadline: 'To provide quality healthcare services at an affordable cost (not for profit)',
      heroSubheadline: 'A Hospital with excellent professional services to community in accordance with the principles of Islam.',
    } as any,
  })

  await payload.updateGlobal({
    slug: 'homepage',
    locale: 'ur',
    data: {
      welcomeBadge: 'الخدمت راضی ہسپتال راولپنڈی میں خوش آمدید',
      heroHeadline: 'معیاری طبی خدمات مناسب اور بلا منافع لاگت پر فراہم کرنا',
      heroSubheadline: 'اصولِ اسلام کے عین مطابق معاشرے کو بہترین پیشہ ورانہ طبی سہولیات فراہم کرنے والا ہسپتال۔',
    } as any,
  })

  console.log('Homepage global successfully reverted!')
  process.exit(0)
}

revertHomepage().catch((err) => {
  console.error('Failed to revert homepage global:', err)
  process.exit(1)
})
