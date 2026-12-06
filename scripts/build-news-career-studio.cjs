const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'src', 'components', 'admin', 'WebsiteContentStudio.tsx');
let content = fs.readFileSync(file, 'utf8');

// 1. Add newsArticles default constant if not present
if (!content.includes('DEFAULT_STUDIO_NEWS_ARTICLES')) {
  const defaultNewsArticles = `
export interface StudioNewsArticle {
  id: string
  titleEn: string
  titleUr: string
  excerptEn: string
  excerptUr: string
  category: 'hospital_news' | 'health_tips' | 'community' | 'announcement'
  categoryLabelEn: string
  categoryLabelUr: string
  publishedAt: string
  isActive: boolean
}

export const DEFAULT_STUDIO_NEWS_ARTICLES: StudioNewsArticle[] = [
  {
    id: 'news-art-1',
    titleEn: 'Over 1,200 Patients Served at Community Eye & General Health Screening Camp',
    titleUr: 'مفت طبی کیمپ میں ۱۲۰۰ سے زائد مستحق مریضوں کا معائنہ و ادویات کی فراہمی',
    excerptEn: 'Specialist physicians conducted free consultations, blood glucose screenings, and eye pressure examinations for deserving Twin Cities residents.',
    excerptUr: 'ماہر امراض چشم اور معالجین کی جانب سے شوگر، بلڈ پریشر اور بینائی کے مفت معائنے کے ساتھ مفت ادویات فراہم کی گئیں۔',
    category: 'community',
    categoryLabelEn: 'Hospital News',
    categoryLabelUr: 'ہسپتال کی خبریں',
    publishedAt: '2026-10-27T16:54:01.500Z',
    isActive: true,
  },
  {
    id: 'news-art-2',
    titleEn: 'Expanded Mother & Child Inpatient Care Wing Commissioned on Floor 2',
    titleUr: 'منزل دوم پر جدید مادر و بچہ وارڈ اور نرسری کا باقاعدہ افتتاح',
    excerptEn: 'The maternal and neonatal healthcare complex on Floor 2 has added dedicated nursery incubators and private post-delivery recovery suites.',
    excerptUr: 'ماں اور نومولود بچوں کے لیے جدید این آئی سی یو انکیوبیٹرز اور پرائیویٹ ریکوری سویٹس کا اضافہ کر دیا گیا ہے۔',
    category: 'hospital_news',
    categoryLabelEn: 'Hospital News',
    categoryLabelUr: 'ہسپتال کی خبریں',
    publishedAt: '2026-10-27T16:54:00.159Z',
    isActive: true,
  },
  {
    id: 'news-art-3',
    titleEn: 'Installation of Advanced Automated Clinical Chemistry Analyzer at Main Campus',
    titleUr: 'مرکزی لیبارٹری میں جدید ترین خودکار کلینیکل کیمسٹری اینالائزر کی تنصیب',
    excerptEn: 'Alkhidmat Raazi Hospital has upgraded its central diagnostic laboratory with high-throughput analyzers, reducing reporting turnaround times for acute cardiac and renal profiles.',
    excerptUr: 'راضی ہسپتال کی تشخیصی لیب میں خودکار جاپانی مشینری کی تنصیب سے دل اور گردوں کے اہم ٹیسٹس کی رپورٹس کم ترین وقت میں دستیاب ہوں گی۔',
    category: 'hospital_news',
    categoryLabelEn: 'Hospital News',
    categoryLabelUr: 'ہسپتال کی خبریں',
    publishedAt: '2026-10-27T16:53:58.764Z',
    isActive: true,
  },
]
`;
  content = content.replace(
    `export type StudioTab =`,
    `${defaultNewsArticles}\nexport type StudioTab =`
  );
}

// 2. Add state variables inside ContentStudioInner
if (!content.includes('const [newsArticles, setNewsArticles]')) {
  const stateVars = `
  const [newsArticles, setNewsArticles] = useState<StudioNewsArticle[]>(DEFAULT_STUDIO_NEWS_ARTICLES)
  const [newsBulletinsHeadingEn, setNewsBulletinsHeadingEn] = useState('Published Bulletins & Press Releases')
  const [newsBulletinsHeadingUr, setNewsBulletinsHeadingUr] = useState('شائع شدہ خبریں و بیانات')

  const [careerCvHeadingEn, setCareerCvHeadingEn] = useState('Submit Your CV for Upcoming Opportunities')
  const [careerCvHeadingUr, setCareerCvHeadingUr] = useState('مستقبل کے مواقع کے لیے سی وی ارسال کریں')
  const [careerCvBodyEn, setCareerCvBodyEn] = useState('Alkhidmat Raazi Hospital continuously accepts qualified applications for medical consultants, nursing officers, and clinical support staff for upcoming departmental rosters.')
  const [careerCvBodyUr, setCareerCvBodyUr] = useState('الخدمت راضی ہسپتال میں ڈاکٹرز، نرسنگ اور پیرامیڈیکل اسٹاف کی بھرتی وقتاً فوقتاً کی جاتی ہے۔ اپنا اپڈیٹ شدہ سی وی محکمہ ہیومن ریسورسز کو ارسال کریں۔')
  const [careerHrHeadingEn, setCareerHrHeadingEn] = useState('Connect with Human Resources')
  const [careerHrHeadingUr, setCareerHrHeadingUr] = useState('محکمہ ہیومن ریسورسز سے رابطہ')
`;
  content = content.replace(
    `  const [newsSections, setNewsSections] = useState<DynamicCmsSection[]>(DEFAULT_NEWS_SECTIONS)`,
    `  const [newsSections, setNewsSections] = useState<DynamicCmsSection[]>(DEFAULT_NEWS_SECTIONS)${stateVars}`
  );
}

// 3. Hydrate in applyLiveConfig
if (!content.includes('if (Array.isArray(d.newsArticles)) setNewsArticles(d.newsArticles)')) {
  const hydration = `
    if (Array.isArray(d.newsArticles) && d.newsArticles.length > 0) setNewsArticles(d.newsArticles)
    if (d.newsBulletinsHeadingEn !== undefined) setNewsBulletinsHeadingEn(d.newsBulletinsHeadingEn)
    if (d.newsBulletinsHeadingUr !== undefined) setNewsBulletinsHeadingUr(d.newsBulletinsHeadingUr)
    if (d.careerCvHeadingEn !== undefined) setCareerCvHeadingEn(d.careerCvHeadingEn)
    if (d.careerCvHeadingUr !== undefined) setCareerCvHeadingUr(d.careerCvHeadingUr)
    if (d.careerCvBodyEn !== undefined) setCareerCvBodyEn(d.careerCvBodyEn)
    if (d.careerCvBodyUr !== undefined) setCareerCvBodyUr(d.careerCvBodyUr)
    if (d.careerHrHeadingEn !== undefined) setCareerHrHeadingEn(d.careerHrHeadingEn)
    if (d.careerHrHeadingUr !== undefined) setCareerHrHeadingUr(d.careerHrHeadingUr)
`;
  content = content.replace(
    `    if (Array.isArray(d.newsSections) && d.newsSections.length > 0) setNewsSections(d.newsSections)`,
    `    if (Array.isArray(d.newsSections) && d.newsSections.length > 0) setNewsSections(d.newsSections)${hydration}`
  );
}

// 4. Serialize in buildFullStudioPayload and saveToLocalStorage
if (!content.includes('newsArticles,')) {
  const payloadFields = `
      newsArticles,
      newsBulletinsHeadingEn,
      newsBulletinsHeadingUr,
      careerCvHeadingEn,
      careerCvHeadingUr,
      careerCvBodyEn,
      careerCvBodyUr,
      careerHrHeadingEn,
      careerHrHeadingUr,
`;
  content = content.replace(
    `      newsSections: customNews || newsSections,`,
    `      newsSections: customNews || newsSections,${payloadFields}`
  );
  content = content.replace(
    `        newsSections,`,
    `        newsSections,${payloadFields}`
  );
}

fs.writeFileSync(file, content, 'utf8');
console.log('Successfully added newsArticles and career variables to WebsiteContentStudio.tsx');

