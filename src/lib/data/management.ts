export interface ManagementLeader {
  id: string
  name: string
  nameUr: string
  titleEn: string
  titleUr: string
  initials: string
  photoUrl: string
  photoShape?: 'square' | 'circle'
  frameShape?: 'square' | 'circle'
  hasMessage?: boolean
  messageEn?: string
  messageUr?: string
  quranVerseEn?: string
  quranVerseUr?: string
  credentialsEn?: string
  credentialsUr?: string
  roleDescriptionEn?: string
  roleDescriptionUr?: string
  tier: 'board' | 'team' | 'committee' | 'superintendent'
}

export interface ManagementSectionsData {
  boardLeaders: ManagementLeader[]
  boardTeam: ManagementLeader[]
  managementBoard: ManagementLeader[] // legacy alias
  managementCommittee: ManagementLeader[]
  superintendents: ManagementLeader[]
  // Legacy aliases for backward compatibility
  topRow: ManagementLeader[]
  bottomRow: ManagementLeader[]
}

/**
 * Hospital Leadership Data (Patch FF — Management Restructure & Naming Conventions)
 * Three distinct sections:
 * Section 1: Board of Management & Team (Top 2 Leaders + 3 Team Members)
 * Section 2: Management Committee (Members)
 * Section 3: Deputy Medical Superintendents (DMSs)
 * 
 * Strict Client Invariants:
 * 1. Title Case for names and designations (no ALL CAPS).
 * 2. Exact approved prefixes: Dr., Prof., Assoc. Prof., Engr., Mr., Ms.
 * 3. Exact official messages for Chairman & MS.
 */
const BOARD_LEADERS: ManagementLeader[] = [
  {
    id: 'engr-abu-umair-zahid',
    name: 'Engr. Abu Umair Zahid',
    nameUr: 'انجینئر ابو عمر زاہد',
    titleEn: 'Chairman',
    titleUr: 'چیئرمین',
    initials: 'Z',
    photoUrl: '/media/management/engr-abu-umar-zahid.webp',
    hasMessage: true,
    messageEn: `All praise is due to Allah.

Al-Khidmat Raazi Hospital, which began its journey as a modest Outpatient Department (OPD), has today emerged as a distinguished model of humanitarian service, recognized far and wide for its commitment to compassionate healthcare.

The provision of quality medical services to the public—strictly on a cost-only basis and without discrimination—has become a continuous source of benefit, serving millions of people over the years. At the same time, for those who lack the means to afford treatment, we deeply value the spirit of generosity and selfless support shown by our donors, who enable the provision of healthcare fi sabilillah.

We also acknowledge, with gratitude, the tireless dedication of our medical professionals, hospital staff, and Alkhidmat volunteers, whose collective efforts form the backbone of this noble mission. Placing our complete trust in Allah, we reaffirm our resolve that—through the continued support of our benefactors—this journey of compassion, service, and welfare will, by the will of Allah, continue uninterrupted.

Insha’Allah.`,
    messageUr: `تمام تعریفیں اللہ تعالیٰ کے لیے ہیں۔

الخدمت رازی ہسپتال، جس کا آغاز ایک معمولی آؤٹ پیشنٹ ڈیپارٹمنٹ (او پی ڈی) سے ہوا تھا، آج انسانی خدمت کا ایک نمایاں نمونہ بن کر ابھرا ہے، جو ہمدردانہ اور معیاری صحت کی دیکھ بھال کے لیے دور دور تک جانا جاتا ہے۔

عوام الناس کو بغیر کسی تفریق کے اور خالصتاً لاگت کی بنیاد پر معیاری طبی خدمات کی فراہمی مسلسل فائدے کا ذریعہ بن چکی ہے، جس سے سالہا سال لاکھوں افراد مستفید ہو رہے ہیں۔ اس کے ساتھ ساتھ، جو لوگ علاج معالجے کے اخراجات برداشت کرنے کی استطاعت نہیں رکھتے، ہم اپنے مخیر حضرات کے ایثار اور سخاوت کے جذبے کو قدر کی نگاہ سے دیکھتے ہیں، جو فی سبیل اللہ علاج کی فراہمی کو ممکن بناتے ہیں۔

ہم اپنے طبی ماہرین، ہسپتال کے عملے اور الخدمت کے رضا کاروں کی انتھک محنت اور خلوص کا بھی تہہ دل سے اعتراف کرتے ہیں، جن کی مشترکہ کاوشیں اس عظیم مشن کی ریڑھ کی ہڈی ہیں۔ اللہ تعالیٰ پر مکمل توکل اور اپنے بہی خواہوں کے تعاون سے ہم اپنے اس عزم کا اعادہ کرتے ہیں کہ ہمدردی، خدمت اور فلاح کا یہ سفر، ان شاء اللہ، بلا تعطل جاری رہے گا۔`,
    quranVerseEn: `“The example of those who spend their wealth in the way of Allah is like a grain which grows seven ears; in every ear there are a hundred grains. And Allah multiplies for whom He wills. And Allah is All-Encompassing, All-Knowing.” (Surah Al-Baqarah 2:261)`,
    quranVerseUr: `”مَّثَلُ الَّذِينَ يُنفِقُونَ أَمْوَالَهُمْ فِي سَبِيلِ اللَّهِ كَمَثَلِ حَبَّةٍ أَنبَتَتْ سَبْعَ سَنَابِلَ فِي كُلِّ سُنبُلَةٍ مِّائَةُ حَبَّةٍ ۗ وَاللَّهُ يُضَاعِفُ لِمَن يَشَاءُ ۗ وَاللَّهُ وَاسِعٌ عَلِيمٌ“ (سورۃ البقرہ: 261)`,
    roleDescriptionEn: 'Institutional governance, strategic leadership, and philanthropic vision.',
    roleDescriptionUr: 'ہسپتال کی حکمت عملی، ادارہ جاتی گورننس اور فلاحی وژن کی قیادت۔',
    tier: 'board',
  },
  {
    id: 'asst-prof-dr-usman-zafar',
    name: 'Assoc. Prof. Dr. Usman Zafar',
    nameUr: 'ایسوسی ایٹ پروفیسر ڈاکٹر عثمان ظفر',
    titleEn: 'Secretary and MS',
    titleUr: 'سیکرٹری و ایم ایس',
    initials: 'UZ',
    photoUrl: '/media/management/dr-usman-zafar.webp',
    hasMessage: true,
    messageEn: `At Al-Khidmat Raazi Hospital Rawalpindi, our focus remains firmly on delivering safe, evidence-based, and standardized healthcare services in accordance with national regulatory requirements and international best practices. Continuous improvement in clinical governance, patient safety, infection control, and quality assurance remains central to our operations.

Over the years, the hospital has strengthened its clinical infrastructure, specialist services, diagnostic capabilities, and critical care systems to respond effectively to the evolving healthcare needs of the community. Emphasis is placed on multidisciplinary care, ethical medical practice, and the use of appropriate technology to ensure accurate diagnosis and effective treatment outcomes.

Supported by a skilled team of consultants, nurses, allied health professionals, and support staff, Al-Khidmat Raazi Hospital remains committed to professional excellence, clinical accountability, and sustainable healthcare delivery.`,
    messageUr: `الخدمت رازی ہسپتال راولپنڈی میں ہماری تمام تر توجہ قومی ریگولیٹری تقاضوں اور بین الاقوامی بہترین طریقہ کار کے مطابق محفوظ، شواہد پر مبنی اور معیاری طبی خدمات کی فراہمی پر مرکوز ہے۔ کلینیکل گورننس، مریضوں کے تحفظ، انفیکشن کنٹرول اور کوالٹی اشورینس میں مسلسل بہتری ہمارے روزمرہ آپریشنز کا بنیادی حصہ ہے۔

گزشتہ برسوں کے دوران، ہسپتال نے اپنے کلینیکل انفراسٹرکچر، سپیشلسٹ سروسز، تشخیصی صلاحیتوں اور انتہائی نگہداشت کے شعبہ جات کو مضبوط کیا ہے تاکہ کمیونٹی کی بدلتی ہوئی طبی ضروریات کا مؤثر طریقے سے جواب دیا جا سکے۔ کثیر الشعبہ جاتی نگہداشت، اخلاقی طبی طریقۂ کار اور درست تشخیص و مؤثر علاج کے لیے جدید ترین ٹیکنالوجی کے استعمال پر خصوصی زور دیا جاتا ہے۔

ماہر کنسلٹنٹس، نرسز، الائیڈ ہیلتھ پروفیشنلز اور سپورٹ اسٹاف کی باصلاحیت ٹیم کے تعاون سے، الخدمت رازی ہسپتال پیشہ ورانہ مہارت، کلینیکل جوابدہی اور پائیدار صحت کی سہولیات کی فراہمی کے لیے پرعزم ہے۔`,
    credentialsEn: 'MBBS | MRCP (Medicine) UK | PGD (Diabetes) | Vice Chairman, Alkhidmat Health Foundation',
    credentialsUr: 'ایم بی بی ایس | ایم آر سی پی (میڈیسن) یو کے | پی جی ڈی (ذیابیطس) | وائس چیئرمین الخدمت ہیلتھ فاؤنڈیشن',
    roleDescriptionEn: 'Clinical governance, hospital operations, and healthcare delivery excellence.',
    roleDescriptionUr: 'طبی و کلینیکل شعبہ جات، روزمرہ ہسپتال آپریشنز اور علاج کے معیار کی نگرانی۔',
    tier: 'board',
  },
]

// ── Section 1: Management Board (Top 2 Leaders) ──────────────────────────────
// Only Engr. Abu Umair Zahid (Chairman) & Assoc. Prof. Dr. Usman Zafar (Medical Superintendent)
const BOARD_TEAM: ManagementLeader[] = []

// ── Section 2: Members Of The Management Committee (FF.5) ───────────────────
const MANAGEMENT_COMMITTEE: ManagementLeader[] = [
  // ── Row 2 (3 Cards - Real Photos) ──────────────────────────────────────────
  {
    id: 'arshad-farooq',
    name: 'Syed Arshad Farooq',
    nameUr: 'سید ارشد فاروق',
    titleEn: 'Vice Chairman',
    titleUr: 'وائس چیئرمین',
    initials: 'SAF',
    photoUrl: '/media/management/arshad-farooq.webp',
    tier: 'committee',
  },
  {
    id: 'zia-ullah-chohan',
    name: 'Zia Ullah Chohan',
    nameUr: 'ضیاء اللہ چوہان',
    titleEn: 'Member',
    titleUr: 'رکن',
    initials: 'ZC',
    photoUrl: '/media/management/zia-ullah-chohan.webp',
    tier: 'committee',
  },
  {
    id: 'dr-hassan-zia',
    name: 'Dr Hassaan Zia',
    nameUr: 'ڈاکٹر حسن ضیاء',
    titleEn: 'Member',
    titleUr: 'رکن',
    initials: 'HZ',
    photoUrl: '/media/doctors/portraits-normalized/dr-hassan-zia.webp',
    tier: 'committee',
  },
  // ── Row 3 (3 Cards - Silhouettes) ──────────────────────────────────────────
  {
    id: 'brig-dr-asif-nawaz',
    name: 'Brig. (Retd) Dr. Asif Nawaz',
    nameUr: 'بریگیڈیئر ریٹائرڈ ڈاکٹر آصف نواز',
    titleEn: 'Member',
    titleUr: 'رکن',
    initials: 'AN',
    photoUrl: '/media/management/management-silhouette.webp',
    tier: 'committee',
  },
  {
    id: 'gulzar-abbasi',
    name: 'Gulzar Abbasi',
    nameUr: 'گلزار عباسی',
    titleEn: 'Member',
    titleUr: 'رکن',
    initials: 'GA',
    photoUrl: '/media/management/management-silhouette.webp',
    tier: 'committee',
  },
  {
    id: 'brig-dr-faheem-ahmed-subhani',
    name: 'Brig. (Retd) Dr. Faheem Ahmed Subhani',
    nameUr: 'بریگیڈیئر ریٹائرڈ ڈاکٹر فہیم احمد سبحانی',
    titleEn: 'Member',
    titleUr: 'رکن',
    initials: 'FS',
    photoUrl: '/media/management/management-silhouette.webp',
    tier: 'committee',
  },
  // ── Row 4 (2 Cards) ────────────────────────────────────────────────────────
  {
    id: 'sheikh-masood-ahmed',
    name: 'Sheikh Masood Ahmed',
    nameUr: 'شیخ مسعود احمد',
    titleEn: 'Member',
    titleUr: 'رکن',
    initials: 'MA',
    photoUrl: '/media/management/management-silhouette.webp',
    tier: 'committee',
  },
  {
    id: 'dr-abdul-ghani-waseem',
    name: 'Dr. Abdul Ghani Waseem',
    nameUr: 'ڈاکٹر عبد الغنی وسیم',
    titleEn: 'Member',
    titleUr: 'رکن',
    initials: 'AW',
    photoUrl: '/media/management/management-silhouette.webp',
    tier: 'committee',
  },
]

// ── Section 3: Deputy Medical Superintendents (Removed per client instruction) ─
const SUPERINTENDENTS: ManagementLeader[] = []

export const MANAGEMENT_LEADERSHIP: ManagementSectionsData = {
  boardLeaders: BOARD_LEADERS,
  boardTeam: BOARD_TEAM,
  managementBoard: [...BOARD_LEADERS, ...BOARD_TEAM],
  managementCommittee: MANAGEMENT_COMMITTEE,
  superintendents: SUPERINTENDENTS,
  // Legacy aliases
  topRow: BOARD_LEADERS,
  bottomRow: SUPERINTENDENTS,
}
