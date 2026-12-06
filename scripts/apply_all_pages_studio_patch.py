import os
import re

studio_path = os.path.join(os.path.dirname(__file__), '..', 'src', 'components', 'admin', 'WebsiteContentStudio.tsx')
with open(studio_path, 'r', encoding='utf-8') as f:
    content = f.read()

print("Original content length:", len(content))

# 1. Ensure DEFAULT_ABOUT_SECTIONS import
if 'DEFAULT_ABOUT_SECTIONS' not in content:
    content = content.replace(
        "import { DEFAULT_CAREER_SECTIONS, DEFAULT_NEWS_SECTIONS, type DynamicCmsSection } from '@/lib/cms/dynamic-sections'",
        "import { DEFAULT_CAREER_SECTIONS, DEFAULT_NEWS_SECTIONS, DEFAULT_ABOUT_SECTIONS, type DynamicCmsSection } from '@/lib/cms/dynamic-sections'"
    )

# 2. Add state variables for About Page if not present
about_state_block = """  // ═══════════════════════════════════════════════════════════════════════════
  // ABOUT PAGE STATE (/about) — 2006 STORY, 250 BEDS, AL-RAZI LEGACY, PHC & SECTIONS
  // ═══════════════════════════════════════════════════════════════════════════
  const [aboutSections, setAboutSections] = useState<DynamicCmsSection[]>(DEFAULT_ABOUT_SECTIONS)
  const [aboutTitleEn, setAboutTitleEn] = useState('Alkhidmat Raazi Hospital Rawalpindi — At a glance')
  const [aboutTitleUr, setAboutTitleUr] = useState('الخدمت راضی ہسپتال راولپنڈی — ایک نظر میں')
  const [aboutHeritageHeadingEn, setAboutHeritageHeadingEn] = useState('Two Decades of Healing in the Twin Cities')
  const [aboutHeritageHeadingUr, setAboutHeritageHeadingUr] = useState('راولپنڈی و اسلام آباد کے لاکھوں شہریوں کا قابل اعتماد شفا خانہ')
  const [aboutHeritageBodyEn, setAboutHeritageBodyEn] = useState('Named after the legendary physician Abu Bakr Muhammad ibn Zakariyya al-Razi, pioneer of clinical medicine and medical ethics, Raazi Hospital upholds the standard that medicine is a noble trust. Equipped with digital radiology, fully licensed pathology laboratories, modern surgical suites, pediatric incubators, and round-the-clock emergency medical teams, we ensure patients receive care without delay.')
  const [aboutHeritageBodyUr, setAboutHeritageBodyUr] = useState('راضی ہسپتال کا نام نامور مسلم طبیب ابو بکر محمد بن زکریا الرازی کے نام پر رکھا گیا ہے جنہوں نے طب اور اخلاقیات میں انقلابی خدمات انجام دیں۔ ہم اسی جذبے کے تحت راولپنڈی اور ملحقہ علاقوں کے مریضوں کو ہمہ وقت طبی نگہداشت پیش کرتے ہیں۔')
  const [aboutPhcHeadingEn, setAboutPhcHeadingEn] = useState('Punjab Healthcare Commission Certified')
  const [aboutPhcHeadingUr, setAboutPhcHeadingUr] = useState('پنجاب ہیلتھ کیئر کمیشن سے منظور شدہ')
  const [aboutHeroImage, setAboutHeroImage] = useState('/media/gallery/raazi-hospital-main-entry.webp')
  const [careerTitleEn, setCareerTitleEn] = useState('Careers at Alkhidmat Raazi Hospital')
  const [careerTitleUr, setCareerTitleUr] = useState('الخدمت راضی ہسپتال میں کیریئر کے مواقع')
  const [careerExcerptEn, setCareerExcerptEn] = useState('Join our mission of compassionate, high-standard patient care. Explore clinical and administrative career opportunities at Alkhidmat Raazi Hospital Rawalpindi.')
  const [careerExcerptUr, setCareerExcerptUr] = useState('انسانیت کی خدمت اور شاندار طبی ماحول میں شمولیت اختیار کریں۔ پنجاب ہیلتھ کیئر کمیشن سے تصدیق شدہ کیٹگری-۱ ہسپتال میں کیریئر رہنمائی۔')
  const [careerHeroImage, setCareerHeroImage] = useState('/media/hospital/front-entrance.webp')
  const [newsTitleEn, setNewsTitleEn] = useState('Latest News & Medical Initiatives')
  const [newsTitleUr, setNewsTitleUr] = useState('ہسپتال کی سرگرمیاں اور مفت طبی کیمپس')
  const [newsExcerptEn, setNewsExcerptEn] = useState('Stay informed on upcoming community welfare medical camps, clinical technology advancements, and seasonal health alerts from Raazi Hospital.')
  const [newsExcerptUr, setNewsExcerptUr] = useState('الخدمت راضی ہسپتال راولپنڈی کے زیر اہتمام ہونے والے فلاحی طبی کیمپس، نئی تشخیصی مشینری کی تنصیب اور عوامی صحت کی اہم ہدایات۔')
  const [newsBadgeEn, setNewsBadgeEn] = useState('Hospital Newsroom & Camps')
  const [newsBadgeUr, setNewsBadgeUr] = useState('کمیونٹی سروسز')
"""

if 'const [aboutSections, setAboutSections]' not in content:
    target = "  const [careerSections, setCareerSections] = useState<DynamicCmsSection[]>(DEFAULT_CAREER_SECTIONS)"
    content = content.replace(target, about_state_block + "\n" + target)
    print("2. Added aboutSections and page header states")

# 3. Add About dynamic section action helpers
about_helpers_block = """  // ─── About Page Dynamic Section Handlers ─────────────────────────────────
  const handleAddAboutSection = () => {
    const newSec: DynamicCmsSection = {
      id: `sec_about_${Date.now()}`,
      titleEn: 'New Institutional Section',
      titleUr: 'نیا ادارہ جاتی سیکشن',
      subtitleEn: 'Healthcare Excellence',
      subtitleUr: 'طبی معیار',
      badgeEn: 'Institutional',
      badgeUr: 'ادارہ جاتی',
      contentEn: 'Add comprehensive details about Raazi Hospital facilities, history, or services...',
      contentUr: '',
      ctaTextEn: 'Learn More',
      ctaUrl: '/about',
      imagePosition: 'right',
      imageUrl: '/media/facility/raazi-operation-theatre-surgical-suite.webp',
      bgStyle: 'default',
      order: aboutSections.length + 1,
      isEnabled: true,
    }
    const updated = [...aboutSections, newSec]
    setAboutSections(updated)
    saveToLocalStorage()
    setToastType('success')
    setToastMessage(`✅ Added section to About page: ${newSec.titleEn}`)
  }

  const handleAddAboutSectionPreset = (presetKey: string) => {
    let preset: Partial<DynamicCmsSection> = {}
    if (presetKey === 'alrazi') {
      preset = {
        titleEn: 'The Vision & Philosophy of Abu Bakr al-Razi',
        titleUr: 'ابوبکر محمد بن زکریا الرازی کا طبی فلسفہ و وژن',
        subtitleEn: 'Father of Clinical Medicine & Patient Dignity',
        subtitleUr: 'کلینیکل طب کے بانی اور مریض کے وقار کے علمبردار',
        badgeEn: 'Historical Heritage',
        badgeUr: 'تاریخی ورثہ',
        contentEn: 'Named after the greatest clinician of the Islamic Golden Age, Alkhidmat Raazi Hospital honors the timeless principles of scientific observation, empirical diagnosis, and compassionate charity. Abu Bakr al-Razi insisted that healing must never be denied to those without wealth.',
        contentUr: 'اسلامی تاریخ کے عظیم ترین طبیب کے نام سے منسوب، راضی ہسپتال سائنسی تحقیق، درست تشخیص اور بلا تفریق ہمدردی کے اصولوں پر قائم ہے۔ الرازی کا واضح فرمان تھا کہ علاج کسی دولت مند کا حق نہیں بلکہ ہر انسان کی بنیادی ضرورت ہے۔',
        ctaTextEn: 'Read Complete Heritage',
        ctaUrl: '/about',
        imagePosition: 'left',
        imageUrl: '/media/branding/alkhidmat-raazi-hospital-logo.png',
        bgStyle: 'subtle-blue',
      }
    } else if (presetKey === 'shariah') {
      preset = {
        titleEn: '100% Shariah-Vetted Patient Welfare & Zakat Mechanism',
        titleUr: '۱۰۰ فیصد شرعی مصدقہ زکوٰۃ و مریض فلاحی نظام',
        subtitleEn: 'Independent Shariah Advisory & Audit Oversight',
        subtitleUr: 'مستقل شریعہ ایڈوائزری کمیٹی کی زیر نگرانی',
        badgeEn: 'Shariah Compliant',
        badgeUr: 'شریعہ کمپلائنٹ',
        contentEn: 'Every rupee of healthcare Zakat is scrutinized through a rigorous Shariah desk audit. Deserving patients undergoing complex general, orthopedic, or gynecological surgeries receive complete fee waivers, lab coverage, and free life-saving medications Fi Sabeelillah.',
        contentUr: 'زکوٰۃ و صدقات کے ایک ایک روپے کا مکمل آڈٹ کیا جاتا ہے۔ نادار مریضوں کے بڑے آپریشنز، ڈائیلاسز اور ادویات کی فراہمی بغیر کسی معاوضے کے فی سبیل اللہ کی جاتی ہے۔',
        ctaTextEn: 'Donate to Patient Fund',
        ctaUrl: '/donate',
        imagePosition: 'right',
        imageUrl: '/media/facility/raazi-dialysis-nephrology-center.webp',
        bgStyle: 'default',
      }
    } else if (presetKey === 'expansion') {
      preset = {
        titleEn: '250-Bed Modernization & Tertiary Care Expansion',
        titleUr: '۲۵۰ بستروں کی جدید اپ گریڈیشن اور توسیعی منصوبہ',
        subtitleEn: 'Vision 2030 Healthcare Infrastructure',
        subtitleUr: 'ویژن ۲۰۳۰ جدید طبی سہولیات',
        badgeEn: 'Infrastructure',
        badgeUr: 'تعمیر و ترقی',
        contentEn: 'To meet the expanding healthcare needs of Rawalpindi, Islamabad, and northern regions, Raazi Hospital has integrated modular laminar air-flow operating theaters, dedicated neonatal intensive care incubators, and computerized 24/7 diagnostic wings.',
        contentUr: 'جڑواں شہروں کی بڑھتی ہوئی آبادی کے پیش نظر راضی ہسپتال میں جدید لیمینار ایئر فلو آپریشن تھیٹرز، جدید این آئی سی یو اور چوبیس گھنٹے کمپیوٹرائزڈ لیب کی سہولت شامل کی گئی ہے۔',
        ctaTextEn: 'Explore Campus Facilities',
        ctaUrl: '/locations',
        imagePosition: 'top',
        imageUrl: '/media/facility/raazi-operation-theatre-surgical-suite.webp',
        bgStyle: 'bordered',
      }
    }

    const newSec: DynamicCmsSection = {
      id: `sec_about_${Date.now()}`,
      titleEn: preset.titleEn || 'New Section',
      titleUr: preset.titleUr || '',
      subtitleEn: preset.subtitleEn || '',
      subtitleUr: preset.subtitleUr || '',
      badgeEn: preset.badgeEn || 'Active',
      badgeUr: preset.badgeUr || '',
      contentEn: preset.contentEn || '',
      contentUr: preset.contentUr || '',
      ctaTextEn: preset.ctaTextEn || '',
      ctaUrl: preset.ctaUrl || '',
      imagePosition: (preset.imagePosition as any) || 'none',
      imageUrl: preset.imageUrl || '',
      bgStyle: (preset.bgStyle as any) || 'default',
      order: aboutSections.length + 1,
      isEnabled: true,
    }
    const updated = [...aboutSections, newSec]
    setAboutSections(updated)
    saveToLocalStorage()
    setToastType('success')
    setToastMessage(`✅ Added About preset: ${newSec.titleEn}`)
  }

  const handleMoveAboutSection = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1
    if (targetIdx < 0 || targetIdx >= aboutSections.length) return
    const updated = [...aboutSections]
    const temp = updated[index]
    updated[index] = updated[targetIdx]
    updated[targetIdx] = temp
    updated.forEach((s, idx) => { s.order = idx + 1 })
    setAboutSections(updated)
    saveToLocalStorage()
  }

  const handleMoveAboutSectionToTop = (index: number) => {
    if (index === 0) return
    const updated = [...aboutSections]
    const [item] = updated.splice(index, 1)
    if (item) updated.unshift(item)
    updated.forEach((s, idx) => { s.order = idx + 1 })
    setAboutSections(updated)
    saveToLocalStorage()
  }

  const handleMoveAboutSectionToBottom = (index: number) => {
    if (index === aboutSections.length - 1) return
    const updated = [...aboutSections]
    const [item] = updated.splice(index, 1)
    if (item) updated.push(item)
    updated.forEach((s, idx) => { s.order = idx + 1 })
    setAboutSections(updated)
    saveToLocalStorage()
  }

  const handleDuplicateAboutSection = (sec: DynamicCmsSection) => {
    const duplicate: DynamicCmsSection = {
      ...sec,
      id: `sec_about_${Date.now()}`,
      titleEn: `${sec.titleEn} (Copy)`,
      titleUr: sec.titleUr ? `${sec.titleUr} (کاپی)` : '',
      order: aboutSections.length + 1,
    }
    const updated = [...aboutSections, duplicate]
    setAboutSections(updated)
    saveToLocalStorage()
    setToastType('success')
    setToastMessage(`✅ Duplicated section: ${duplicate.titleEn}`)
  }

  const handleDeleteAboutSection = (id: string) => {
    if (confirm('Are you sure you want to delete this section from the About page?')) {
      const updated = aboutSections.filter((s) => s.id !== id)
      updated.forEach((s, idx) => { s.order = idx + 1 })
      setAboutSections(updated)
      saveToLocalStorage()
    }
  }
"""

if 'const handleAddAboutSection =' not in content:
    target = "  const handleAddCareerSection = () => {"
    content = content.replace(target, about_helpers_block + "\n" + target)
    print("3. Added About section helper functions")

# 4. Update navItems to include all 26 pages
old_nav_items_start = "  const navItems = [\n    { id: 'home', label: '1. Home Page'"
if old_nav_items_start in content:
    # Find the end of navItems array
    end_idx = content.find("  ]\n\n\n  // ═════════════", content.find(old_nav_items_start))
    if end_idx != -1:
        new_nav_items = """  const navItems = [
    { id: 'home', label: '1. Home Page', urLabel: '۱. ہوم پیج', icon: Home, sectionsCount: 12 },
    { id: 'about', label: '2. About Raazi (/about)', urLabel: '۲. ہمارے بارے میں', icon: Building, sectionsCount: (aboutSections?.length || 0) + 5 },
    { id: 'careers', label: '3. Careers Page (/career)', urLabel: '۳. کیریئرز و اسامیاں', icon: Briefcase, sectionsCount: (careerSections?.length || 0) + 4 },
    { id: 'news', label: '4. News & Articles (/news)', urLabel: '۴. خبریں و مضامین', icon: Newspaper, sectionsCount: (newsSections?.length || 0) + 3 },
    { id: 'contact', label: '5. Contact & Helplines (/contact)', urLabel: '۵. رابطہ و ہیلپ لائنز', icon: Phone, sectionsCount: 6 },
    { id: 'donate', label: '6. Donate & Zakat (/donate)', urLabel: '۶. عطیات و زکوٰۃ', icon: Heart, sectionsCount: 4 },
    { id: 'patient_guide', label: '7. Patient Guide (/patient-guide)', urLabel: '۷. مریض رہنمائی و رولز', icon: BookOpen, sectionsCount: 5 },
    { id: 'impact', label: '8. 20-Year Impact (/impact)', urLabel: '۸. انسانیت کی خدمت ۲۰ سال', icon: HeartPulse, sectionsCount: 6 },
    { id: 'management', label: '9. Management & Board (/management)', urLabel: '۹. انتظامی قیادت و بورڈ', icon: UserCheck, sectionsCount: (managementData.boardLeaders.length + managementData.managementCommittee.length + (managementData.superintendents?.length || 0)) },
    { id: 'doctors', label: '10. Consultants Directory (/doctors)', urLabel: '۱۰. کنسلٹنٹس ڈائریکٹری', icon: Users, sectionsCount: doctorsList.length },
    { id: 'departments', label: '11. Departments & Specialties (/departments)', urLabel: '۱۱. شعبہ جات', icon: Stethoscope, sectionsCount: departmentsList.length },
    { id: 'services', label: '12. Services Catalog (/services)', urLabel: '۱۲. طبی خدمات', icon: HeartHandshake, sectionsCount: servicesList.length },
    { id: 'emergency', label: '13. Emergency 24/7 (R-5, R-6, R-10)', urLabel: '۱۳. ایمرجنسی ۲۴/۷', icon: AlertTriangle, sectionsCount: 3 },
    { id: 'locations', label: '14. Campus Blocks & Maps (/locations)', urLabel: '۱۴. کیمپس بلاکس و راستہ', icon: MapPin, sectionsCount: campusBlocksList.length },
    { id: 'licenses', label: '15. PHC Licenses & Quality (/licenses)', urLabel: '۱۵. قانونی لائسنس', icon: Award, sectionsCount: 4 },
    { id: 'eservices', label: '16. Home Sampling & Delivery (/e-services)', urLabel: '۱۶. ہوم سروسز', icon: Activity, sectionsCount: 3 },
    { id: 'timings', label: '17. OPD Timings Directory (/doctor-timings)', urLabel: '۱۷. او پی ڈی اوقات کار', icon: Clock, sectionsCount: 3 },
    { id: 'appointments', label: '18. Appointments Booking (/appointments)', urLabel: '۱۸. اپوائنٹمنٹس', icon: Calendar, sectionsCount: 3 },
    { id: 'portal', label: '19. Patient Digital Portal (/portal)', urLabel: '۱۹. مریض پورٹل', icon: LayoutTemplate, sectionsCount: 3 },
    { id: 'gallery', label: '20. Clinical Media Gallery (/gallery)', urLabel: '۲۰. ہسپتال گیلری', icon: Camera, sectionsCount: 6 },
    { id: 'legal', label: '21. Legal & Policies (/legal)', urLabel: '۲۱. پالیسیز و حقوق مریض', icon: Shield, sectionsCount: 6 },
    { id: 'facilities', label: '22. Facilities & Hierarchy', urLabel: '۲۲. سہولیات و بلڈنگز', icon: Building2, sectionsCount: campusBlocksList.length },
    { id: 'external_links', label: '23. Lab Reports & External Portals', urLabel: '۲۳. بیرونی پورٹلز', icon: FileSpreadsheet, sectionsCount: 4 },
    { id: 'settings', label: '24. Website Settings & Header', urLabel: '۲۴. ویب سائٹ سیٹنگز', icon: Settings, sectionsCount: 5 },
    { id: 'footer', label: '25. Website Footer Architecture', urLabel: '۲۵. ویب سائٹ فوٹر', icon: ShieldCheck, sectionsCount: 4 },
    { id: 'pages', label: '26. All Pages Overview & Hub', urLabel: '۲۶. تمام پبلک صفحات', icon: Layers, sectionsCount: ALL_PUBLIC_PAGES.length },
  ]"""
        content = content[:content.find(old_nav_items_start)] + new_nav_items + content[end_idx + 4:]
        print("4. Replaced navItems with all 26 pages")

# 5. Update buildFullStudioPayload
if 'aboutSections: customAbout || aboutSections' not in content:
    content = content.replace(
        "      careerSections: customCareers || careerSections,",
        """      aboutSections: (customAbout as any) || aboutSections,
      aboutTitleEn,
      aboutTitleUr,
      aboutHeritageHeadingEn,
      aboutHeritageHeadingUr,
      aboutHeritageBodyEn,
      aboutHeritageBodyUr,
      aboutPhcHeadingEn,
      aboutPhcHeadingUr,
      aboutHeroImage,
      careerTitleEn,
      careerTitleUr,
      careerExcerptEn,
      careerExcerptUr,
      careerHeroImage,
      newsTitleEn,
      newsTitleUr,
      newsExcerptEn,
      newsExcerptUr,
      newsBadgeEn,
      newsBadgeUr,
      careerSections: customCareers || careerSections,"""
    )
    # Also update argument list of buildFullStudioPayload
    content = content.replace(
        "  const buildFullStudioPayload = (\n    customDoctors?: Doctor[],\n    customCareers?: DynamicCmsSection[],\n    customNews?: DynamicCmsSection[]\n  ) => {",
        "  const buildFullStudioPayload = (\n    customDoctors?: Doctor[],\n    customCareers?: DynamicCmsSection[],\n    customNews?: DynamicCmsSection[],\n    customAbout?: DynamicCmsSection[]\n  ) => {"
    )
    print("5. Updated buildFullStudioPayload with aboutSections and page headers")

# 6. Update applyLiveConfig
if 'if (Array.isArray(d.aboutSections) && d.aboutSections.length > 0) setAboutSections(d.aboutSections)' not in content:
    content = content.replace(
        "    // Dynamic Page Sections (Careers & News)\n    if (Array.isArray(d.careerSections) && d.careerSections.length > 0) setCareerSections(d.careerSections)",
        """    // Dynamic Page Sections (About, Careers, News)
    if (Array.isArray(d.aboutSections) && d.aboutSections.length > 0) setAboutSections(d.aboutSections)
    if (d.aboutTitleEn !== undefined) setAboutTitleEn(d.aboutTitleEn)
    if (d.aboutTitleUr !== undefined) setAboutTitleUr(d.aboutTitleUr)
    if (d.aboutHeritageHeadingEn !== undefined) setAboutHeritageHeadingEn(d.aboutHeritageHeadingEn)
    if (d.aboutHeritageHeadingUr !== undefined) setAboutHeritageHeadingUr(d.aboutHeritageHeadingUr)
    if (d.aboutHeritageBodyEn !== undefined) setAboutHeritageBodyEn(d.aboutHeritageBodyEn)
    if (d.aboutHeritageBodyUr !== undefined) setAboutHeritageBodyUr(d.aboutHeritageBodyUr)
    if (d.aboutPhcHeadingEn !== undefined) setAboutPhcHeadingEn(d.aboutPhcHeadingEn)
    if (d.aboutPhcHeadingUr !== undefined) setAboutPhcHeadingUr(d.aboutPhcHeadingUr)
    if (d.aboutHeroImage !== undefined) setAboutHeroImage(d.aboutHeroImage)
    if (d.careerTitleEn !== undefined) setCareerTitleEn(d.careerTitleEn)
    if (d.careerTitleUr !== undefined) setCareerTitleUr(d.careerTitleUr)
    if (d.careerExcerptEn !== undefined) setCareerExcerptEn(d.careerExcerptEn)
    if (d.careerExcerptUr !== undefined) setCareerExcerptUr(d.careerExcerptUr)
    if (d.careerHeroImage !== undefined) setCareerHeroImage(d.careerHeroImage)
    if (d.newsTitleEn !== undefined) setNewsTitleEn(d.newsTitleEn)
    if (d.newsTitleUr !== undefined) setNewsTitleUr(d.newsTitleUr)
    if (d.newsExcerptEn !== undefined) setNewsExcerptEn(d.newsExcerptEn)
    if (d.newsExcerptUr !== undefined) setNewsExcerptUr(d.newsExcerptUr)
    if (d.newsBadgeEn !== undefined) setNewsBadgeEn(d.newsBadgeEn)
    if (d.newsBadgeUr !== undefined) setNewsBadgeUr(d.newsBadgeUr)
    if (Array.isArray(d.careerSections) && d.careerSections.length > 0) setCareerSections(d.careerSections)"""
    )
    print("6. Updated applyLiveConfig with aboutSections and page headers")

with open(studio_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Applied patch up to step 6 successfully.")

