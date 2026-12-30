import { getLocale, setRequestLocale } from 'next-intl/server'
import Link from 'next/link'
import {
  PhoneCall,
  AlertOctagon,
  Navigation,
  Clock,
  MapPin,
  ShieldAlert,
  Activity,
  Ambulance,
  HeartPulse,
  Baby,
  ExternalLink,
  CheckCircle2
} from 'lucide-react'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { PageLayout } from '@/components/layout/PageLayout'
import { LiveEmergencyBlocksGrid } from '@/components/cms/LiveStudioWidgets'
import { cn } from '@/lib/utils'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  return {
    title: isUrdu
      ? 'چوبیس گھنٹے ایمرجنسی و ایمبولینس — الخدمت رازی ہسپتال راولپنڈی'
      : '24/7 Emergency & Ambulance Helpline — Al-Khidmat Raazi Hospital',
    description: isUrdu
      ? 'فوری طبی ہنگامی امداد کے لیے ابھی کال کریں: 051111122333۔ ٹراما سینٹر چاندنی چوک راولپنڈی ہمہ وقت الرٹ۔'
      : 'Immediate 24/7 emergency response, ambulance dispatch, and trauma triage at Chandni Chowk, Rawalpindi. Call 051 111 122 333.',
  }
}

export default async function EmergencyPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale === 'ur' ? 'ur' : 'en')
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu

  const emergencyBlocks = [
    {
      code: 'R-5',
      titleEn: 'Gynae Emergency',
      titleUr: 'گائنی ایمرجنسی',
      descEn: 'Dedicated maternal and obstetric emergency care at Al-Khidmat Raazi Gyne Block.',
      descUr: 'الخدمت رازی گائنی بلاک (R-5)، زچگی و گائنی ایمرجنسی خدمات۔',
      buildingNameEn: 'Al-Khidmat Raazi Gyne Block (Block R-5)',
      buildingNameUr: 'الخدمت رازی گائنی بلاک (بلاک R-5)',
      imageUrl: '/media/locations/block-r5-gyne-block.webp',
      mapsUrl: 'https://maps.app.goo.gl/6p3aNUvxty5GaCPUA?g_st=aw',
    },
    {
      code: 'R-6',
      titleEn: 'Medicine Emergency',
      titleUr: 'میڈیسن ایمرجنسی',
      descEn: 'Acute adult medicine emergency and critical trauma care at Surgical Block (Block R-6).',
      descUr: 'الخدمت رازی ہسپتال سرجیکل بلاک (R-6)، فوری ریسوسیٹیشن و داخلہ۔',
      buildingNameEn: 'Al-Khidmat Raazi Hospital Surgical Block (Block R-6)',
      buildingNameUr: 'الخدمت رازی ہسپتال سرجیکل بلاک (بلاک R-6)',
      imageUrl: '/media/locations/block-r6-surgical-block.webp',
      mapsUrl: 'https://maps.app.goo.gl/5gu3RV73bZXyJZs27?g_st=aw',
    },
    {
      code: 'R-10',
      titleEn: 'Paeds / Children Hospital Emergency',
      titleUr: 'بچوں کی ایمرجنسی',
      descEn: 'All types of peadiatric emergencies managed, 24/7 under care of dedicated peadiatric doctors.',
      descUr: 'الخدمت رازی بچوں کا ہسپتال (R-10)، چوبیس گھنٹے اطفال ایمرجنسی و پی آئی سی یو۔',
      buildingNameEn: 'Al-Khidmat Raazi Children Hospital (Block R-10)',
      buildingNameUr: 'الخدمت رازی بچوں کا ہسپتال (بلاک R-10)',
      imageUrl: '/media/locations/block-r10-children-hospital.webp',
      mapsUrl: 'https://maps.app.goo.gl/LjqDb9KhNEmRjM377?g_st=aw',
    },
  ]

  const emergencyProtocols = [
    {
      titleEn: 'Severe Chest Pain / Heart Attack',
      titleUr: 'سینے میں شدید درد یا دل کا دورہ',
      stepsEn: 'Keep patient seated upright. Loosen tight clothing. Do not walk. Dial emergency hotline immediately.',
      stepsUr: 'مریض کو سیدھا بٹھائیں، کپڑے ڈھیلے کریں، چلنے نہ دیں اور فوری ایمرجنسی ہیلپ لائن پر رابطہ کریں۔',
      icon: <HeartPulse className="h-6 w-6 text-red-600" />,
    },
    {
      titleEn: 'Heavy Bleeding & Physical Trauma',
      titleUr: 'شدید خون بہنا یا حادثاتی چوٹ',
      stepsEn: 'Apply continuous firm direct pressure with clean cloth. Do not remove embedded objects. Keep warm.',
      stepsUr: 'صاف کپڑے سے زخم کو مضبوطی سے دبائیں، اگر کوئی چیز پیوست ہو تو مت نکالیں اور مریض کو گرم رکھیں۔',
      icon: <Activity className="h-6 w-6 text-red-600" />,
    },
    {
      titleEn: 'Pediatric Breathing Difficulty or Seizures',
      titleUr: 'بچے کو سانس کی تکلیف یا جھٹکے',
      stepsEn: "Keep airway clear. Turn child gently on side if vomiting. Rush directly to Raazi Children's Hospital.",
      stepsUr: 'بچے کی سانس کی نالی صاف رکھیں، الٹی کی صورت میں کروٹ دلائیں اور فوراً بچوں کے ہسپتال لائیں۔',
      icon: <Baby className="h-6 w-6 text-red-600" />,
    },
    {
      titleEn: 'Stroke Signs (FAST Protocol)',
      titleUr: 'فالج کی علامات (چہرہ ٹیڑھا، بولنے میں رکاوٹ)',
      stepsEn: 'Face drooping, arm weakness, speech difficulty: note exact time and bring to hospital within golden hour.',
      stepsUr: 'چہرے کا ایک رخ ٹیڑھا ہونا، ہاتھ میں کمزوری، زبان لڑکھڑانا: بغیر تاخیر فوراً ہسپتال ایمرجنسی لائیں۔',
      icon: <ShieldAlert className="h-6 w-6 text-red-600" />,
    },
  ]

  return (
    <PageLayout>
      <div className={cn('min-h-screen bg-neutral-900 text-white pb-20', isRTL && 'text-right')}>
      {/* Lifesaving Red Call Banner */}
      <section className="bg-brand-red-700 py-6 sm:py-8">
        <div className="container-site max-w-4xl text-center">

          <h1 className={cn(
            'text-2xl sm:text-4xl font-black text-white tracking-tight',
            isUrdu ? 'font-urdu-heading leading-[1.6]' : ''
          )}>
            {isUrdu ? 'چوبیس گھنٹے ہنگامی طبی نگہداشت' : '24/7 Emergency Care'}
          </h1>

          <p className={cn(
            'mt-3 text-red-100 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed',
            isUrdu && 'font-urdu text-sm sm:text-base leading-[2.1]'
          )}>
            {isUrdu
              ? 'فوری طبی امداد، ٹراما ریسوسیٹیشن اور تمام بڑے شعبہ جات کے لیے ہمہ وقت ایمرجنسی خدمات دستیاب ہیں۔'
              : 'Immediate trauma triage, rapid stabilization, and dedicated round-the-clock emergency care.'}
          </p>
        </div>
      </section>

      {/* Emergency Maps Section (Exactly 3 Emergency Map Cards) */}
      <section className="container-site pt-6 pb-10 sm:pt-8 sm:pb-12">
        <div className="max-w-5xl mx-auto">
          <LiveEmergencyBlocksGrid isUrdu={isUrdu} initialBlocks={emergencyBlocks} />
        </div>
      </section>

      {/* Critical First-Aid Protocols While En Route */}
      <section className="container-site py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-red-400">
              {isUrdu ? 'ہسپتال پہنچنے تک ابتدائی طبی امداد' : 'Immediate Care Steps While En Route'}
            </span>
            <h2 className={cn('text-2xl font-bold text-white mt-1', isUrdu && 'font-urdu text-urdu-xl')}>
              {isUrdu ? 'طبی ایمرجنسی میں کیا کریں؟' : 'First-Aid Instructions for Common Emergencies'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {emergencyProtocols.map((p, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-neutral-800/50 border border-neutral-700 flex items-start gap-4"
              >
                <div className="h-10 w-10 rounded-xl bg-red-950/80 border border-red-800 flex items-center justify-center shrink-0">
                  {p.icon}
                </div>
                <div>
                  <h3 className={cn('font-bold text-white text-base', isUrdu && 'font-urdu text-urdu-sm')}>
                    {isUrdu ? p.titleUr : p.titleEn}
                  </h3>
                  <p className={cn('text-xs text-neutral-300 mt-1.5 leading-relaxed', isUrdu && 'font-urdu text-urdu-xs leading-[1.8]')}>
                    {isUrdu ? p.stepsUr : p.stepsEn}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      </div>
    </PageLayout>
  )
}
