export interface GalleryItem {
  id: string
  titleEn: string
  titleUr: string
  category: 'surgical' | 'neonatal' | 'inpatient' | 'exterior' | 'future'
  categoryLabelEn: string
  categoryLabelUr: string
  descEn: string
  descUr: string
  imageUrl: string
  thumbnailUrl: string
  metaBadgeEn: string
  metaBadgeUr: string
  locationBlockEn: string
  locationBlockUr: string
}

export const GALLERY_DATA: GalleryItem[] = [
  // 1. Surgical - Advanced Surgical Lighting & Anesthesia Suite
  {
    id: 'ot-surgical-suite',
    titleEn: 'Advanced Surgical Lighting & Anesthesia Suite',
    titleUr: 'جدید سرجیکل لائٹس اور اینستھیزیا اسٹیشن',
    category: 'surgical',
    categoryLabelEn: 'Surgical Suites',
    categoryLabelUr: 'سرجیکل سوٹس',
    descEn: 'Equipped with positive pressure laminar airflow, modern surgical towers, LED shadowless operating lights, and automated sterilization systems for high-complexity laparoscopic and general surgeries.',
    descUr: 'مثبت دباؤ لیمینار ایئر فلو، جدید سرجیکل ٹاورز، شیڈو لیس لائٹس اور جدید سٹرلائزیشن سسٹم سے آراستہ آپریشن تھیٹر۔',
    imageUrl: '/media/gallery/raazi-surgical-lights-anesthesia-station.webp',
    thumbnailUrl: '/media/gallery/raazi-surgical-lights-anesthesia-station.webp',
    metaBadgeEn: 'Class 100 Laminar Airflow',
    metaBadgeUr: 'کلاس ۱۰۰ لیمینار فلو',
    locationBlockEn: 'R-6 Surgical Block · 2nd Floor',
    locationBlockUr: 'آر ۶ سرجیکل بلاک · دوسری منزل'
  },
  // 2. Surgical - Advanced Operation Theatre Suite
  {
    id: 'ot-operation-suite',
    titleEn: 'Multi-Disciplinary Operation Theatre Suite',
    titleUr: 'ملٹی ڈسپلنری جدید آپریشن تھیٹر سوٹ',
    category: 'surgical',
    categoryLabelEn: 'Surgical Suites',
    categoryLabelUr: 'سرجیکل سوٹس',
    descEn: 'State-of-the-art operating suite supporting general surgery, urology, orthopedics, and gynecological procedures with real-time patient telemetry and sterile ventilation.',
    descUr: 'جدید ترین آپریشن تھیٹر سوٹ جہاں جنرل سرجری، یورالوجی، آرتھوپیڈکس اور گائنی سرجریاں پی ایچ سی معیارات کے مطابق کی جاتی ہیں۔',
    imageUrl: '/media/gallery/raazi-operation-theatre-surgical-suite.webp',
    thumbnailUrl: '/media/gallery/raazi-operation-theatre-surgical-suite.webp',
    metaBadgeEn: 'Multi-Specialty Theatre',
    metaBadgeUr: 'کثیر الشعبہ تھیٹر',
    locationBlockEn: 'R-6 Surgical Block · Theatre 2',
    locationBlockUr: 'آر ۶ سرجیکل بلاک · تھیٹر ۲'
  },
  // 3. Surgical - Operating Theatre Airlock Access
  {
    id: 'ot-theatre-airlock',
    titleEn: 'Sterile Operating Theatre Airlock Portal',
    titleUr: 'سٹرائل آپریشن تھیٹر ایئر لاک پورٹل',
    category: 'surgical',
    categoryLabelEn: 'Surgical Suites',
    categoryLabelUr: 'سرجیکل سوٹس',
    descEn: 'Differential-pressure sterile transition airlock safeguarding surgical theaters against airborne pathogens and maintaining hospital environmental hygiene.',
    descUr: 'مخصوص دباؤ کا حامل ایئر لاک کوریڈور جو آپریشن تھیٹر کو جراثیم سے مکمل محفوظ رکھتا ہے۔',
    imageUrl: '/media/gallery/raazi-operating-theatre-airlock.webp',
    thumbnailUrl: '/media/gallery/raazi-operating-theatre-airlock.webp',
    metaBadgeEn: 'Differential Pressure Airlock',
    metaBadgeUr: 'ایئر لاک پورٹل',
    locationBlockEn: 'R-6 Surgical Block · Sterile Bay',
    locationBlockUr: 'آر ۶ سرجیکل بلاک · سٹرائل زون'
  },
  // 4. Surgical - Sterile Surgical Corridor
  {
    id: 'ot-sterilization',
    titleEn: 'Operating Room Sterile Scrub & Airlock Zone',
    titleUr: 'آپریشن روم سٹرائل اسکراب و ایئر لاک زون',
    category: 'surgical',
    categoryLabelEn: 'Surgical Suites',
    categoryLabelUr: 'سرجیکل سوٹس',
    descEn: 'Strict infection prevention and control (IPC) airlock zones adhering to Punjab Healthcare Commission guidelines, ensuring zero cross-contamination in surgical theaters.',
    descUr: 'پنجاب ہیلتھ کیئر کمیشن کے معیارات کے عین مطابق انفیکشن سے پاک سٹرائل ماحول اور ایئر لاک کوریڈورز۔',
    imageUrl: '/media/gallery/raazi-sterile-surgical-corridor.webp',
    thumbnailUrl: '/media/gallery/raazi-sterile-surgical-corridor.webp',
    metaBadgeEn: 'PHC Infection-Control Certified',
    metaBadgeUr: 'پی ایچ سی تصدیق شدہ',
    locationBlockEn: 'R-6 Surgical Block',
    locationBlockUr: 'آر ۶ سرجیکل بلاک'
  },
  // 5. Surgical - Equipment Sterilization
  {
    id: 'ot-equipment-sterilization',
    titleEn: 'Central Surgical Instrument Sterilization Station',
    titleUr: 'سرجیکل انسٹرومنٹ سٹرلائزیشن اسٹیشن',
    category: 'surgical',
    categoryLabelEn: 'Surgical Suites',
    categoryLabelUr: 'سرجیکل سوٹس',
    descEn: 'Autoclave autoclaving and chemical sterilization infrastructure ensuring comprehensive instrument reprocessing and sterility for surgical operations.',
    descUr: 'آٹو کلیو اور کیمیکل سٹرلائزیشن کا مکمل انتظام جو تمام سرجیکل آلات کی سو فیصد جراثیم کشی یقینی بناتا ہے۔',
    imageUrl: '/media/gallery/raazi-operating-room-equipment-sterilization.webp',
    thumbnailUrl: '/media/gallery/raazi-operating-room-equipment-sterilization.webp',
    metaBadgeEn: 'CSSD Standard Protocol',
    metaBadgeUr: 'سی ایس ایس ڈی پروٹوکول',
    locationBlockEn: 'R-6 Surgical Block · CSSD Unit',
    locationBlockUr: 'آر ۶ سرجیکل بلاک · سٹرلائزیشن یونٹ'
  },

  // 6. Neonatal - Advanced Neonatal Intensive Care Unit (NICU)
  {
    id: 'nicu-incubator-suite',
    titleEn: 'Advanced Neonatal Intensive Care Unit (NICU)',
    titleUr: 'نوزائیدہ بچوں کا انتہائی نگہداشت یونٹ (این آئی سی یو)',
    category: 'neonatal',
    categoryLabelEn: 'Maternal & Neonatal',
    categoryLabelUr: 'نوزائیدہ و زچگی',
    descEn: 'Microprocessor-controlled infant incubators, multi-parameter monitors, and LED phototherapy stations caring for premature and critically ill newborns 24 hours a day.',
    descUr: 'قبل از وقت پیدا ہونے والے اور نازک حالت نوزائیدہ بچوں کے لیے جدید مائیکرو پروسیسر انکیوبیٹرز اور فوٹو تھراپی۔',
    imageUrl: '/media/gallery/raazi-neonatal-incubator-suite.webp',
    thumbnailUrl: '/media/gallery/raazi-neonatal-incubator-suite.webp',
    metaBadgeEn: '24/7 Neonatologist On-Duty',
    metaBadgeUr: '۲۴/۷ نوزائیدہ ماہر ڈاکٹر',
    locationBlockEn: 'R-10 Children Hospital / R-5 Gyne Block',
    locationBlockUr: 'آر ۱۰ اطفال ہسپتال / آر ۵ گائنی بلاک'
  },
  // 7. Neonatal - Continuous Vital Monitoring Bay
  {
    id: 'nicu-monitoring',
    titleEn: 'Continuous Vital Neonatal Monitoring Bay',
    titleUr: 'نوزائیدہ نگہداشت وائٹل مانیٹرنگ بے',
    category: 'neonatal',
    categoryLabelEn: 'Maternal & Neonatal',
    categoryLabelUr: 'نوزائیدہ و زچگی',
    descEn: 'Dedicated specialized baby nursery with round-the-clock oxygenation, pulse oximetry, and temperature regulation for over 900 safe childbirths delivered monthly.',
    descUr: 'ماہانہ ۹۰۰ سے زائد محفوظ ولادتوں کے لیے مسلسل آکسیجن اور ٹمپریچر کنٹرول کی خصوصی سہولت۔',
    imageUrl: '/media/gallery/raazi-nicu-clinical-monitoring.webp',
    thumbnailUrl: '/media/gallery/raazi-nicu-clinical-monitoring.webp',
    metaBadgeEn: 'Over 900 Births / Month',
    metaBadgeUr: 'ماہانہ ۹۰۰+ محفوظ پیدائشیں',
    locationBlockEn: 'R-10 Children Hospital',
    locationBlockUr: 'آر ۱۰ اطفال ہسپتال'
  },
  // 8. Neonatal - Maternal & Child Incubator Bay
  {
    id: 'nicu-maternal-child-bay',
    titleEn: 'Maternal & Infant Incubator Critical Bay',
    titleUr: 'مدر اینڈ چائلڈ انکیوبیٹر کریٹیکل بے',
    category: 'neonatal',
    categoryLabelEn: 'Maternal & Neonatal',
    categoryLabelUr: 'نوزائیدہ و زچگی',
    descEn: 'Dedicated high-dependency incubator bay providing constant thermal regulation, oxygen blending, and neonatal pulse monitoring by certified nurse specialists.',
    descUr: 'ماہر نرسوں کی زیر نگرانی مسلسل تھرمل اور آکسیجن کنٹرول کی نوزائیدہ انکیوبیٹر سہولت۔',
    imageUrl: '/media/gallery/raazi-maternal-child-incubator-bay.webp',
    thumbnailUrl: '/media/gallery/raazi-maternal-child-incubator-bay.webp',
    metaBadgeEn: 'Advanced Temperature Control',
    metaBadgeUr: 'تھرمل ریگولیشن سسٹم',
    locationBlockEn: 'R-5 Maternal & Child Block',
    locationBlockUr: 'آر ۵ زچگی و اطفال بلاک'
  },
  // 9. Neonatal - Intensive Care Cribs
  {
    id: 'nicu-intensive-cribs',
    titleEn: 'Neonatal High-Dependency Intensive Cribs',
    titleUr: 'این آئی سی یو ہائی ڈیپینڈنسی کربز',
    category: 'neonatal',
    categoryLabelEn: 'Maternal & Neonatal',
    categoryLabelUr: 'نوزائیدہ و زچگی',
    descEn: 'Ergonomic clinical cribs designed for close post-operative neonatal observation, pediatric medication delivery, and maternal bonding support.',
    descUr: 'پیدائش کے بعد بچوں کی مسلسل نگہداشت، ادویات اور نگرانی کے لیے مخصوص کلینیکل کربز۔',
    imageUrl: '/media/gallery/raazi-neonatal-intensive-care-cribs.webp',
    thumbnailUrl: '/media/gallery/raazi-neonatal-intensive-care-cribs.webp',
    metaBadgeEn: 'Specialized Nursing Care',
    metaBadgeUr: 'خصوصی نرسنگ نگہداشت',
    locationBlockEn: 'R-10 Children Wing · Ward A',
    locationBlockUr: 'آر ۱۰ چلڈرن ونگ · وارڈ اے'
  },
  // 10. Neonatal - Nursery Care
  {
    id: 'nicu-nursery-care',
    titleEn: 'Specialized Neonatal Nursery Care Facility',
    titleUr: 'خصوصی نوزائیدہ نرسری نگہداشت یونٹ',
    category: 'neonatal',
    categoryLabelEn: 'Maternal & Neonatal',
    categoryLabelUr: 'نوزائیدہ و زچگی',
    descEn: 'Cleanroom-standard nursery with HEPA air filtration for newborns requiring short-term transitional care, antibiotic therapy, and nutritional feeding support.',
    descUr: 'ہیپا فلٹریشن سے آراستہ جدید نرسری جہاں نوزائیدہ بچوں کو ٹرانزیشنل نگہداشت فراہم کی جاتی ہے۔',
    imageUrl: '/media/gallery/raazi-neonatal-nursery-care.webp',
    thumbnailUrl: '/media/gallery/raazi-neonatal-nursery-care.webp',
    metaBadgeEn: 'HEPA Filtered Environment',
    metaBadgeUr: 'ہیپا فلٹرڈ ماحول',
    locationBlockEn: 'R-10 Children Wing',
    locationBlockUr: 'آر ۱۰ چلڈرن ونگ'
  },
  // 11. Neonatal - Observation Monitor
  {
    id: 'nicu-observation-monitor',
    titleEn: 'Precision Multi-Parameter Neonatal Monitor',
    titleUr: 'پریسیشن ملٹی پیرامیٹر نوزائیدہ مانیٹر',
    category: 'neonatal',
    categoryLabelEn: 'Maternal & Neonatal',
    categoryLabelUr: 'نوزائیدہ و زچگی',
    descEn: 'Continuous electrocardiography, respiration rate, SpO2, and non-invasive blood pressure telemetry ensuring immediate clinical response to vital signs deviations.',
    descUr: 'دل کی دھڑکن، آکسیجن اور بلڈ پریشر کی مسلسل لائیو مانیٹرنگ جو ہنگامی ردعمل کو فوری بناتی ہے۔',
    imageUrl: '/media/gallery/raazi-neonatal-observation-monitor.webp',
    thumbnailUrl: '/media/gallery/raazi-neonatal-observation-monitor.webp',
    metaBadgeEn: 'Real-time Vital Telemetry',
    metaBadgeUr: 'لائیو ٹیلی میٹری',
    locationBlockEn: 'NICU Critical Station 4',
    locationBlockUr: 'این آئی سی یو اسٹیشن ۴'
  },
  // 12. Neonatal - Area 11 Suite
  {
    id: 'nicu-area-11-suite',
    titleEn: 'Dedicated Area-11 Neonatal Care Suite',
    titleUr: 'ایریا ۱۱ نوزائیدہ نگہداشت سوٹ',
    category: 'neonatal',
    categoryLabelEn: 'Maternal & Neonatal',
    categoryLabelUr: 'نوزائیدہ و زچگی',
    descEn: 'Sub-divided intensive isolation suite for neonates requiring heightened environmental barriers, controlled illumination, and acoustic dampening.',
    descUr: 'خصوصی تنہائی کا حامل پرسکون این آئی سی یو سوٹ جو کمزور بچوں کی تیز صحت یابی میں مددگار ہے۔',
    imageUrl: '/media/gallery/raazi-nicu-area-11-suite.webp',
    thumbnailUrl: '/media/gallery/raazi-nicu-area-11-suite.webp',
    metaBadgeEn: 'Isolation & Quiet Zone',
    metaBadgeUr: 'آئسولیشن زون',
    locationBlockEn: 'Area 11 Neonatal Complex',
    locationBlockUr: 'ایریا ۱۱ کمپلیکس'
  },
  // 13. Neonatal - Phototherapy Unit
  {
    id: 'nicu-phototherapy-unit',
    titleEn: 'Pediatric LED Phototherapy Jaundice Unit',
    titleUr: 'پیڈیاٹرک ایل ای ڈی فوٹو تھراپی یرقان یونٹ',
    category: 'neonatal',
    categoryLabelEn: 'Maternal & Neonatal',
    categoryLabelUr: 'نوزائیدہ و زچگی',
    descEn: 'High-intensity narrow-band blue LED phototherapy stations for rapid and safe reduction of serum bilirubin in neonatal hyperbilirubinemia.',
    descUr: 'نوزائیدہ بچوں میں پیلیا (یرقان) کے فوری اور محفوظ علاج کے لیے جدید نیلی روشنی فوٹو تھراپی یونٹس۔',
    imageUrl: '/media/gallery/raazi-pediatric-phototherapy-unit.webp',
    thumbnailUrl: '/media/gallery/raazi-pediatric-phototherapy-unit.webp',
    metaBadgeEn: 'Intensive Phototherapy',
    metaBadgeUr: 'فوٹو تھراپی علاج',
    locationBlockEn: 'R-10 Children Hospital · Bay B',
    locationBlockUr: 'آر ۱۰ اطفال ہسپتال · بے بی'
  },
  // 14. Neonatal - SCBU Special Care Baby Unit
  {
    id: 'nicu-scbu-care',
    titleEn: 'Special Care Baby Unit (SCBU)',
    titleUr: 'اسپیشل کیئر بے بی یونٹ (ایس سی بی یو)',
    category: 'neonatal',
    categoryLabelEn: 'Maternal & Neonatal',
    categoryLabelUr: 'نوزائیدہ و زچگی',
    descEn: 'Step-down transitional neonatal unit bridging ICU treatment to outpatient discharge, ensuring feeding establishment and stable weight progression.',
    descUr: 'آئی سی یو سے وارڈ کی منتقلی کے لیے خصوصی بے بی یونٹ جہاں خوراک اور وزن کی تسلی بخش بحالی کی جاتی ہے۔',
    imageUrl: '/media/gallery/raazi-special-care-baby-unit.webp',
    thumbnailUrl: '/media/gallery/raazi-special-care-baby-unit.webp',
    metaBadgeEn: 'Step-Down Clinical Unit',
    metaBadgeUr: 'اسٹیپ ڈاؤن یونٹ',
    locationBlockEn: 'SCBU Level 1 · R-10',
    locationBlockUr: 'ایس سی بی یو · آر ۱۰'
  },

  // 15. Inpatient - Specialist Consultant OPD Wing
  {
    id: 'consultant-opd-wing',
    titleEn: 'Specialist Consultant OPD Clinical Wing',
    titleUr: 'ماہر کنسلٹنٹس او پی ڈی کلینکل ونگ',
    category: 'inpatient',
    categoryLabelEn: 'Inpatient Care',
    categoryLabelUr: 'ان پیشنٹ وارڈز',
    descEn: 'Modern specialist outpatient consultation clinics offering morning and evening clinics with PM&DC certified senior medical professors and consultants.',
    descUr: 'پی ایم ڈی سی رجسٹرڈ سینئر پروفیسرز اور کنسلٹنٹس کے لیے جدید او پی ڈی کلینکس جہاں صبح و شام مریضوں کا معائنہ کیا جاتا ہے۔',
    imageUrl: '/media/gallery/raazi-consultant-opd-wing.webp',
    thumbnailUrl: '/media/gallery/raazi-consultant-opd-wing.webp',
    metaBadgeEn: 'Senior Faculty OPD',
    metaBadgeUr: 'سینئر فیکلٹی او پی ڈی',
    locationBlockEn: 'Main Hospital · Patient Wings',
    locationBlockUr: 'مرکزی ہسپتال · مریض وارڈز'
  },
  // 16. Inpatient - Executive Inpatient Ward
  {
    id: 'inpatient-executive-ward',
    titleEn: 'Executive Private Inpatient Ward Suite',
    titleUr: 'ایگزیکٹو پرائیویٹ ان پیشنٹ وارڈ سوٹ',
    category: 'inpatient',
    categoryLabelEn: 'Inpatient Care',
    categoryLabelUr: 'ان پیشنٹ وارڈز',
    descEn: 'Comfortable private and semi-private patient rooms equipped with orthopedic recovery beds, oxygen consoles, nurse call bell systems, and attendant amenities.',
    descUr: 'مریضوں اور تیمارداروں کے آرام کے لیے پرائیویٹ وارڈز جن میں آکسیجن، نرس کال اور آرام دہ بیڈز شامل ہیں۔',
    imageUrl: '/media/gallery/raazi-inpatient-executive-ward.webp',
    thumbnailUrl: '/media/gallery/raazi-inpatient-executive-ward.webp',
    metaBadgeEn: '24/7 Ward Nursing Care',
    metaBadgeUr: '۲۴/۷ نرسنگ سہولت',
    locationBlockEn: 'Inpatient Floors · Main Campus',
    locationBlockUr: 'ان پیشنٹ فلورز · مرکزی کیمپس'
  },
  // 17. Inpatient - OPD Corridor Patient Care
  {
    id: 'inpatient-opd-corridor',
    titleEn: 'Outpatient Care & Consultation Corridor',
    titleUr: 'آؤٹ پیشنٹ کیئر و کنسلٹیشن کوریڈور',
    category: 'inpatient',
    categoryLabelEn: 'Inpatient Care',
    categoryLabelUr: 'ان پیشنٹ وارڈز',
    descEn: 'Well-ventilated clinical corridors linking diagnostic ultrasound, echocardiography, and consulting rooms with dedicated patient seating and wheelchair access.',
    descUr: 'ہوادار اور کشادہ کلینکل کوریڈور جو ڈائیگنوسٹک الٹراساؤنڈ اور ڈاکٹرز کے کمروں کو جوڑتا ہے۔',
    imageUrl: '/media/gallery/raazi-opd-corridor-patient-care.webp',
    thumbnailUrl: '/media/gallery/raazi-opd-corridor-patient-care.webp',
    metaBadgeEn: 'Wheelchair Accessible',
    metaBadgeUr: 'وہیل چیئر رسائی',
    locationBlockEn: 'Ground & 1st Floor Concourse',
    locationBlockUr: 'گراؤنڈ و پہلی منزل'
  },

  // 18. Exterior - Surgical Block R6
  {
    id: 'r6-surgical-block',
    titleEn: 'Al-Khidmat Raazi Surgical Block (R-6)',
    titleUr: 'الخدمت رازی سرجیکل بلاک (آر ۶)',
    category: 'exterior',
    categoryLabelEn: 'Campus & Facilities',
    categoryLabelUr: 'کیمپس اور عمارات',
    descEn: 'Dedicated 50-bed surgical complex housing specialized operating theatres, laparoscopy suites, pre-op staging, and surgical high-dependency recovery.',
    descUr: 'خصوصی ۵۰ بیڈز پر مشتمل سرجیکل کمپلیکس جس میں جنرل سرجری، یورالوجی اور آرتھوپیڈکس کے آپریشن تھیٹرز موجود ہیں۔',
    imageUrl: '/media/gallery/raazi-surgical-block-r6.webp',
    thumbnailUrl: '/media/gallery/raazi-surgical-block-r6.webp',
    metaBadgeEn: '2,000+ Surgeries / Month',
    metaBadgeUr: 'ماہانہ ۲،۰۰۰+ کامیاب سرجریاں',
    locationBlockEn: 'R-6 Block · Chandni Chowk',
    locationBlockUr: 'آر ۶ بلاک · چاندنی چوک'
  },
  // 19. Exterior - Main Daylight Campus Facade
  {
    id: 'exterior-facade-main',
    titleEn: 'Raazi Hospital Main Daylight Campus Facade',
    titleUr: 'رازی ہسپتال مین ڈے لائٹ کیمپس عمارت',
    category: 'exterior',
    categoryLabelEn: 'Campus & Facilities',
    categoryLabelUr: 'کیمپس اور عمارات',
    descEn: 'Prominently located at 25/24-B-1 Chandni Chowk, Satellite Town Rawalpindi, providing quick access from Murree Road and metro routes with dedicated 24/7 emergency ramp.',
    descUr: 'چاندنی چوک سیٹلائٹ ٹاؤن راولپنڈی کے مرکز میں واقع، ۲۴ گھنٹے ایمرجنسی ریمپ اور رسائی کی مکمل سہولت۔',
    imageUrl: '/media/gallery/raazi-hospital-exterior-daylight.webp',
    thumbnailUrl: '/media/gallery/raazi-hospital-exterior-daylight.webp',
    metaBadgeEn: '24/7 Emergency Drop-off',
    metaBadgeUr: '۲۴/۷ ایمرجنسی ڈراپ آف',
    locationBlockEn: 'Chandni Chowk, Rawalpindi',
    locationBlockUr: 'چاندنی چوک، راولپنڈی'
  },
  // 20. Exterior - Main Entry Reception
  {
    id: 'exterior-main-entry',
    titleEn: 'Central Hospital Entrance & Patient Triage Gate',
    titleUr: 'مرکزی ہسپتال گیٹ اور مریض ٹریج ایریا',
    category: 'exterior',
    categoryLabelEn: 'Campus & Facilities',
    categoryLabelUr: 'کیمپس اور عمارات',
    descEn: 'Central reception gate providing direct walk-in patient triage, digital token dispatch, ambulance stretcher transfer, and 24/7 reception support.',
    descUr: 'مرکزی داخلی دروازہ جہاں مریضوں کی فوری رجسٹریشن، ایمبولینس اسٹریچر اور ٹوکن کاؤنٹرز دستیاب ہیں۔',
    imageUrl: '/media/gallery/raazi-hospital-main-entry.webp',
    thumbnailUrl: '/media/gallery/raazi-hospital-main-entry.webp',
    metaBadgeEn: 'Direct Stretcher Access',
    metaBadgeUr: 'براہ راست اسٹریچر رسائی',
    locationBlockEn: 'Main Entrance · Gate 1',
    locationBlockUr: 'مرکزی گیٹ ۱'
  },
  // 21. Exterior - Exterior Facade
  {
    id: 'exterior-campus-facade',
    titleEn: 'Raazi Satellite Town Hospital Facade',
    titleUr: 'رازی ہسپتال سیٹلائٹ ٹاؤن فرنٹ بلڈنگ',
    category: 'exterior',
    categoryLabelEn: 'Campus & Facilities',
    categoryLabelUr: 'کیمپس اور عمارات',
    descEn: 'Multi-story clinical facility serving thousands of families in Rawalpindi and Islamabad with subsidized pharmacy, diagnostic laboratory, and emergency wards.',
    descUr: 'راولپنڈی اور اسلام آباد کے لاکھوں شہریوں کو معیاری و رعایتی علاج فراہم کرنے والی کثیر المنزلہ عمارت۔',
    imageUrl: '/media/gallery/raazi-hospital-exterior-facade.webp',
    thumbnailUrl: '/media/gallery/raazi-hospital-exterior-facade.webp',
    metaBadgeEn: 'Subsidized Healthcare Hub',
    metaBadgeUr: 'رعایتی علاج کا مرکز',
    locationBlockEn: 'Satellite Town Rawalpindi',
    locationBlockUr: 'سیٹلائٹ ٹاؤن، راولپنڈی'
  },
  // 22. Exterior - Street Corner View
  {
    id: 'exterior-corner-view',
    titleEn: 'Chandni Chowk Medical Precinct Corner View',
    titleUr: 'چاندنی چوک میڈیکل کارنر ویو',
    category: 'exterior',
    categoryLabelEn: 'Campus & Facilities',
    categoryLabelUr: 'کیمپس اور عمارات',
    descEn: 'Strategic urban junction ensuring clear ambulance pathways, dedicated drop-off points, and walking distance to Chandni Chowk Metro Bus Station.',
    descUr: 'چاندنی چوک میٹروبس اسٹیشن سے چند قدم کے فاصلے پر جہاں ایمبولینس کی بلا تعطل آمد و رفت ممکن ہے۔',
    imageUrl: '/media/gallery/raazi-hospital-exterior-corner.webp',
    thumbnailUrl: '/media/gallery/raazi-hospital-exterior-corner.webp',
    metaBadgeEn: 'Metro Station Proximity',
    metaBadgeUr: 'میٹرو اسٹیشن کے قریب',
    locationBlockEn: 'Murree Road Junction',
    locationBlockUr: 'مری روڈ جنکشن'
  },
  // 23. Exterior - Street Access
  {
    id: 'exterior-street-access',
    titleEn: 'Emergency Ambulance Access Lane & Street Front',
    titleUr: 'ایمرجنسی ایمبولینس رسائی لین و سامنے کا منظر',
    category: 'exterior',
    categoryLabelEn: 'Campus & Facilities',
    categoryLabelUr: 'کیمپس اور عمارات',
    descEn: 'Dedicated roadway reserved for rapid patient drop-offs, emergency vehicle routing, and continuous civic access 24 hours a day, 365 days a year.',
    descUr: 'سال کے ۳۶۵ دن ۲۴ گھنٹے ایمبولینس اور ایمرجنسی گاڑیوں کے لیے مخصوص آسان راستہ۔',
    imageUrl: '/media/gallery/raazi-hospital-exterior-street.webp',
    thumbnailUrl: '/media/gallery/raazi-hospital-exterior-street.webp',
    metaBadgeEn: 'Rapid Patient Drop-off',
    metaBadgeUr: 'فوری ایمرجنسی راستہ',
    locationBlockEn: 'Emergency Concourse',
    locationBlockUr: 'ایمرجنسی ایریا'
  },

  // 24. Future - Vision 2030 Tower
  {
    id: 'future-surgical-tower',
    titleEn: 'Vision 2030: Raazi Multi-Storey Surgical Tower',
    titleUr: 'ویژن ۲۰۳۰: رازی کثیر المنزلہ سرجیکل ٹاور',
    category: 'future',
    categoryLabelEn: 'Vision 2030',
    categoryLabelUr: 'ویژن ۲۰۳۰',
    descEn: 'Upcoming landmark 500-bed tertiary expansion including dedicated Urology Tower, CT/MRI diagnostic imaging suite, and advanced Organ Transplant theatres.',
    descUr: 'مستقبل کی عظیم الشان توسیع: ۵۰۰ بیڈز، یورو لوجی ٹاور، سی ٹی اسکین، ایم آر آئی اور ٹرانسپلانٹ سنٹر۔',
    imageUrl: '/media/gallery/raazi-surgical-tower-vision-2030.webp',
    thumbnailUrl: '/media/gallery/raazi-surgical-tower-vision-2030.webp',
    metaBadgeEn: '500-Bed Tertiary Hub',
    metaBadgeUr: '۵۰۰ بستروں پر مشتمل ہسپتال',
    locationBlockEn: 'Approved Master Plan 2030',
    locationBlockUr: 'منظور شدہ ماسٹر پلان'
  },
  // 25. Future - Architectural Elevation
  {
    id: 'future-architectural-elevation',
    titleEn: 'Vision 2030: Architectural Blueprint & Elevation',
    titleUr: 'ویژن ۲۰۳۰: آرکیٹیکچرل نقشہ اور توسیعی عمارت',
    category: 'future',
    categoryLabelEn: 'Vision 2030',
    categoryLabelUr: 'ویژن ۲۰۳۰',
    descEn: 'Engineering elevation of the multi-level hospital expansion featuring advanced modular operating theatres, rooftop helipad access, and state-of-the-art dialysis floors.',
    descUr: 'ہسپتال کی مستقبل کی کثیر المنزلہ عمارت کا مکمل انجینئرنگ ڈیزائن جس میں جدید ڈائلیسز فلورز اور آپریشن تھیٹرز شامل ہیں۔',
    imageUrl: '/media/gallery/raazi-hospital-architectural-elevation.webp',
    thumbnailUrl: '/media/gallery/raazi-hospital-architectural-elevation.webp',
    metaBadgeEn: 'Architectural Blueprint',
    metaBadgeUr: 'انجینئرنگ بلیو پرنٹ',
    locationBlockEn: 'Phase 2 Expansion Zone',
    locationBlockUr: 'فیز ۲ توسیعی منصوبہ'
  }
]
