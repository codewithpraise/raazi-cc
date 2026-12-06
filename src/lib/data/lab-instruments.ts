// Official Laboratory Instrumentation Inventory (2026)
// Extracted from official hospital source: latest List of Lab Instruments-2026.xlsx
// Operating at: Al-Khidmat Raazi Diagnostics, 9-B-1 Satellite Town Rawalpindi
// Total verified diagnostic analyzers: 15

export interface LabInstrument {
  sno: number
  name: string
  model: string
  serialNo: string
  manufacturer: string
  status: string
  disciplineEn: string
  disciplineUr: string
  fullTitleEn: string
  fullTitleUr: string
  descEn: string
  descUr: string
  throughput: string
  parameters: string
}

export const LAB_INSTRUMENTS_DATA: LabInstrument[] = [
  {
    "sno": 1,
    "name": "BC-780 Haematology Analyzer",
    "model": "BC-780 7 part",
    "serialNo": "DG6-41000921",
    "manufacturer": "Mindray",
    "status": "RENTAL",
    "disciplineEn": "Hematology",
    "disciplineUr": "ہیمیٹولوجی (خون کے امراض)",
    "fullTitleEn": "Mindray BC-780 7-Part Automated Hematology Analyzer",
    "fullTitleUr": "مائنڈرے BC-780 خودکار ۷ پارٹ ہیمیٹولوجی اینالائزر",
    "descEn": "High-throughput 7-part differential automated hematology workstation using advanced semiconductor laser scatter and flow cytometry technology for ultra-precise cellular diagnostics.",
    "descUr": "جدید لیزر فلو سائٹومیٹری ٹیکنالوجی سے لیس ہائی تھروپٹ ۷ پارٹ خودکار بلڈ اینالائزر جو سفید و سرخ خلیات کی انتہائی درست جانچ کرتا ہے۔",
    "throughput": "Up to 110 tests/hour",
    "parameters": "Complete Blood Count (CBC) with 7-part differential, Reticulocytes, NRBC, and Body Fluids"
  },
  {
    "sno": 2,
    "name": "BC-760 Haematology Analyzer",
    "model": "BC-760 7 part",
    "serialNo": "DG7-5C003800",
    "manufacturer": "Mindray",
    "status": "RENTAL",
    "disciplineEn": "Hematology",
    "disciplineUr": "ہیمیٹولوجی (خون کے خلیات)",
    "fullTitleEn": "Mindray BC-760 7-Part Automated Hematology Analyzer",
    "fullTitleUr": "مائنڈرے BC-760 خودکار ۷ پارٹ ہیمیٹولوجی اینالائزر",
    "descEn": "Parallel automated 7-part hematology analyzer providing rapid dual-track backup for continuous emergency and OPD blood counts with zero turnaround delay.",
    "descUr": "ہنگامی اور او پی ڈی نمونہ جات کی بلا تعطل جانچ کے لیے متوازی ۷ پارٹ خودکار اینالائزر جو تیز ترین نتائج فراہم کرتا ہے۔",
    "throughput": "Up to 80 tests/hour",
    "parameters": "Full CBC, 7-part differential, Platelet indices, and automated flagging"
  },
  {
    "sno": 3,
    "name": "Liftronic H100",
    "model": "Hb Elec-Fully Automated",
    "serialNo": "102M00001272",
    "manufacturer": "Liftronic",
    "status": "RENTAL",
    "disciplineEn": "Specialized Hematology",
    "disciplineUr": "خصوصی ہیمیٹولوجی و تھیلیسیمیا",
    "fullTitleEn": "Liftronic H100 Fully Automated Hemoglobin Electrophoresis Analyzer",
    "fullTitleUr": "لفٹرونک H100 خودکار ہیموگلوبن الیکٹروفورسس سسٹم",
    "descEn": "High-precision HPLC/electrophoresis platform dedicated to Thalassemia screening, variant hemoglobin detection (HbA2, HbF, HbS), and hemoglobinopathies.",
    "descUr": "تھیلیسیمیا اور غیر معمولی ہیموگلوبن کی تشخیص کے لیے مکمل خودکار ہائی پریسیشن الیکٹروفورسس سسٹم۔",
    "throughput": "Fully automated carousel processing",
    "parameters": "Hemoglobin Electrophoresis, HbA2 quantification, HbF, Thalassemia Minor/Major differential"
  },
  {
    "sno": 4,
    "name": "STA  Satellite MAX",
    "model": "Coagulatin-Fully Automated",
    "serialNo": "1746",
    "manufacturer": "Stago",
    "status": "RENTAL",
    "disciplineEn": "Coagulation & Hemostasis",
    "disciplineUr": "خون کا انجماد (کوایگولیشن)",
    "fullTitleEn": "Stago STA Satellite MAX Fully Automated Coagulation Analyzer",
    "fullTitleUr": "اسٹیگو STA سیٹلائٹ میکس خودکار کوایگولیشن اینالائزر",
    "descEn": "Gold-standard French mechanical clot detection and chromogenic testing system for pre-operative clotting profiles and anticoagulant therapy monitoring.",
    "descUr": "فرانسیسی اسٹیگو برانڈ کا ورلڈ اسٹینڈرڈ خودکار کلٹنگ اینالائزر جو آپریشن سے قبل خون جمنے کے ٹیسٹ انتہائی درستگی سے کرتا ہے۔",
    "throughput": "Continuous random-access testing",
    "parameters": "PT / INR, APTT, Fibrinogen, D-Dimer, and Coagulation Factor assays"
  },
  {
    "sno": 5,
    "name": "Cobas C-303 Chemistry Analyzer",
    "model": "C303-Fully Automated.",
    "serialNo": "2125X2-08",
    "manufacturer": "Roche",
    "status": "RENTAL",
    "disciplineEn": "Clinical Biochemistry",
    "disciplineUr": "کلینیکل بائیو کیمسٹری",
    "fullTitleEn": "Roche Cobas C-303 Fully Automated Chemistry Analyzer",
    "fullTitleUr": "روش کوباس C-303 خودکار کلینیکل کیمسٹری اینالائزر",
    "descEn": "Advanced Swiss modular chemistry platform providing photometric precision for metabolic panels, liver enzymes, kidney function, and cardiac markers.",
    "descUr": "سوئٹزرلینڈ کے عالمی معیار کا مکمل خودکار کیمسٹری اینالائزر جو جگر، گردوں، شوگر اور چکنائی کے ٹیسٹ تیز رفتاری سے کرتا ہے۔",
    "throughput": "High-speed modular photometric testing",
    "parameters": "LFTs, RFTs, Lipid Profile, Blood Glucose, Cardiac Enzymes, and Uric Acid"
  },
  {
    "sno": 6,
    "name": "Cobas E-402 Special Chemistry Analyzer",
    "model": "E402-Fully Automated.",
    "serialNo": "2125G4-10",
    "manufacturer": "Roche",
    "status": "RENTAL",
    "disciplineEn": "Special Chemistry & Immunology",
    "disciplineUr": "امیونولوجی و ہارمونز",
    "fullTitleEn": "Roche Cobas E-402 ECLIA Immunoassay Analyzer",
    "fullTitleUr": "روش کوباس E-402 خودکار ایکلیا ہارمون اینالائزر",
    "descEn": "Advanced Electro-Chemi-Luminescence (ECLIA) analyzer for ultra-sensitive quantitative hormone assays, tumor markers, infectious disease serology, and cardiac troponins.",
    "descUr": "جدید الیکٹرو کیمی لیومینیسینس ٹیکنالوجی پر مشتمل اینالائزر جو تھائیرائیڈ، وٹامنز، ہارمونز اور ٹیومر مارکرز کے انتہائی حساس ٹیسٹ کرتا ہے۔",
    "throughput": "Fully automated random access ECLIA",
    "parameters": "Thyroid Profile (TSH, FT3, FT4), Vitamin D3, Fertility Hormones, Troponin-I, Ferritin"
  },
  {
    "sno": 7,
    "name": "Architect c4000-Chemistry Analyzer",
    "model": "c4000-Fully Automated.",
    "serialNo": "C4001459",
    "manufacturer": "Abbott",
    "status": "RENTAL",
    "disciplineEn": "Clinical Biochemistry",
    "disciplineUr": "کلینیکل بائیو کیمسٹری (متوازی یونٹ)",
    "fullTitleEn": "Abbott Architect c4000 Clinical Chemistry Analyzer",
    "fullTitleUr": "ایبٹ آرکیٹیکٹ c4000 خودکار کیمسٹری اینالائزر",
    "descEn": "High-capacity automated clinical chemistry system featuring smartWash technology, reducing carryover to ensure pristine accuracy in routine and stat panels.",
    "descUr": "معروف امریکی کمپنی ایبٹ کا جدید خودکار اینالائزر جو ایمرجنسی اور روٹین کے بائیو کیمیکل ٹیسٹ شفافیت کے ساتھ انجام دیتا ہے۔",
    "throughput": "Up to 800 photometric tests/hour with ISE",
    "parameters": "Electrolytes (Na/K/Cl), Renal & Hepatic profiles, Amylase, Lipase, LDH"
  },
  {
    "sno": 8,
    "name": "Architect i1000-Special Chemistry Analyzer",
    "model": "i1000-Fully Automated.",
    "serialNo": "ISR56639",
    "manufacturer": "Abbott",
    "status": "RENTAL",
    "disciplineEn": "Chemiluminescent Immunoassay",
    "disciplineUr": "ایبٹ آرکیٹیکٹ امیونو کیمسٹری",
    "fullTitleEn": "Abbott Architect i1000SR Special Chemistry / Immunoassay Analyzer",
    "fullTitleUr": "ایبٹ آرکیٹیکٹ i1000SR خودکار کیمی لیومینیسینس اینالائزر",
    "descEn": "Chemiluminescent Microparticle Immunoassay (CMIA) platform engineered for rapid turnaround in cardiac emergencies, hepatitis screening, and oncology diagnostics.",
    "descUr": "کیمی لیومینیسنٹ مائیکرو پارٹیکل سسٹم جو دل کے دورے کے فوری ٹیسٹ، ہیپاٹائٹس بی و سی اور کینسر مارکرز کی تشخیص کرتا ہے۔",
    "throughput": "Up to 100 tests/hour random access",
    "parameters": "Hepatitis B & C markers, HIV screening, Troponin-I, BNP, PSA, and CA-125"
  },
  {
    "sno": 9,
    "name": "Maglumi x3-Immunoassay Analyzer",
    "model": "x3-Fully Automated",
    "serialNo": "0101010034012500027",
    "manufacturer": "Snibe",
    "status": "RENTAL",
    "disciplineEn": "Chemiluminescence Immunoassay (CLIA)",
    "disciplineUr": "سی ایل آئی اے ہارمون و امیونو سسٹم",
    "fullTitleEn": "Snibe Maglumi X3 Fully Automated Immunoassay Analyzer",
    "fullTitleUr": "سنائب میگلومی X3 خودکار امیونواسے اینالائزر",
    "descEn": "Compact high-performance CLIA platform using Magnetic Microbead technology with continuous reagent loading for endocrine and auto-antibody testing.",
    "descUr": "مقناطیسی مائیکرو بیڈ ٹیکنالوجی پر مشتمل جدید خودکار اینالائزر جو اینٹی باڈیز اور آٹو امیون امراض کی جانچ کرتا ہے۔",
    "throughput": "Up to 200 tests/hour",
    "parameters": "Autoimmune profiles (ANA, Anti-dsDNA), specialized fertility panels, growth factors"
  },
  {
    "sno": 10,
    "name": "Electrolytes Analyzer IMS-972 Plus",
    "model": "Electrolytes Analyzer",
    "serialNo": "IMS972005648",
    "manufacturer": "Horron",
    "status": "RENTAL",
    "disciplineEn": "Electrolytes (ISE)",
    "disciplineUr": "الیکٹرولائٹس (نمکیات کا معائنہ)",
    "fullTitleEn": "Horron IMS-972 Plus Automated Electrolytes Analyzer",
    "fullTitleUr": "ہورن IMS-972 پلس خودکار الیکٹرولائٹس اینالائزر",
    "descEn": "Direct Ion-Selective Electrode (ISE) analyzer delivering rapid stat serum and whole-blood electrolyte measurement (Sodium, Potassium, Chloride, Calcium) in under 60 seconds.",
    "descUr": "آئن سلیکٹیو الیکٹروڈ سسٹم جو ۶۰ سیکنڈ سے کم وقت میں خون میں نمکیات (سوڈیم، پوٹاشیم، کلورائیڈ) کے درست نتائج دیتا ہے۔",
    "throughput": "Stat sample results within 45 seconds",
    "parameters": "Na+, K+, Cl-, Ca++, pH, and Total Calcium calculations"
  },
  {
    "sno": 11,
    "name": "AVE - Urine Analyzer",
    "model": "XL-Fully Automated",
    "serialNo": "",
    "manufacturer": "AVE",
    "status": "RENTAL",
    "disciplineEn": "Automated Urinalysis",
    "disciplineUr": "پیشاب کا جدید ترین خوردبینی معائنہ",
    "fullTitleEn": "AVE Automated Urine Sediment & Morphology Analyzer (XL)",
    "fullTitleUr": "اے وی ای خودکار پیشاب تلچھٹ و خلیاتی اینالائزر (XL)",
    "descEn": "Digital microscopy and flow imaging system that captures real-time high-resolution microscopic photography of urinary sediment, casts, crystals, and bacteria.",
    "descUr": "ڈیجیٹل مائیکروسکوپک امیجنگ سے لیس خودکار سسٹم جو پیشاب میں بیکٹیریا، کرسٹلز اور سرخ و سفید خلیات کی تصاویر محفوظ کرتا ہے۔",
    "throughput": "High-throughput automated vision processing",
    "parameters": "RBC, WBC, Epithelial cells, Crystals, Casts, and Bacterial morphological recognition"
  },
  {
    "sno": 12,
    "name": "Cobas  Urine Analyzer",
    "model": "U411-Fully Automated.",
    "serialNo": "14096",
    "manufacturer": "Roche",
    "status": "RENTAL",
    "disciplineEn": "Automated Urinalysis",
    "disciplineUr": "کوباس کیمیکل یورین اینالائزر",
    "fullTitleEn": "Roche Cobas U411 Fully Automated Urine Analyzer",
    "fullTitleUr": "روش کوباس U411 خودکار یورین کیمسٹری اینالائزر",
    "descEn": "Standardized optical strip reader providing accurate, objective multi-wavelength reflectance testing for automated urine dipstick biochemistry.",
    "descUr": "روش برانڈ کا خودکار یورین اینالائزر جو پیشاب میں پروٹین، شوگر، خون اور کیٹونز کا درست معائنہ کرتا ہے۔",
    "throughput": "Up to 600 strips/hour",
    "parameters": "Specific gravity, pH, Leukocytes, Nitrite, Protein, Glucose, Ketones, Urobilinogen, Bilirubin"
  },
  {
    "sno": 13,
    "name": "I Chroma",
    "model": "III",
    "serialNo": "IR3WA300011",
    "manufacturer": "Chroma",
    "status": "RENTAL",
    "disciplineEn": "Fluorescence Immunoassay",
    "disciplineUr": "فلوروسینس امیونو سسٹم",
    "fullTitleEn": "Boditech i-Chroma III Automated Fluorescence Immunoassay System",
    "fullTitleUr": "آئی کروما III خودکار فلوروسینس امیونواسے سسٹم",
    "descEn": "Laser-induced fluorescence analyzer designed for point-of-care rapid quantification of acute phase proteins, cardiac injury, and infection severity.",
    "descUr": "لیزر فلوروسینس سسٹم جو انفیکشن اور سوزش کے ٹیسٹ فوری طور پر فراہم کرنے کے لیے مخصوص ہے۔",
    "throughput": "Multi-channel test incubation",
    "parameters": "High-sensitivity CRP, Procalcitonin (sepsis marker), D-Dimer, and Influenza rapid tests"
  },
  {
    "sno": 14,
    "name": "Bact Alert 3D (Controler)",
    "model": "Blood C/s-Fully Automated",
    "serialNo": "101CM7029",
    "manufacturer": "Bact Alert",
    "status": "RENTAL",
    "disciplineEn": "Automated Blood Culture & Microbiology",
    "disciplineUr": "خودکار بلڈ کلچر مائیکرو بائیولوجی کنٹرولر",
    "fullTitleEn": "bioMérieux BacT/ALERT 3D Automated Microbial Detection System (Controller)",
    "fullTitleUr": "بایو میریو بیکٹ الرٹ 3D خودکار بلڈ کلچر کنٹرولر",
    "descEn": "Continuous colorimetric monitoring controller for blood and sterile body fluid cultures, detecting bacterial and fungal growth early with minimal incubation time.",
    "descUr": "فرانسیسی بایو میریو کا عالمی شہرت یافتہ خودکار بلڈ کلچر کنٹرولر جو خون میں جراثیم کے نمو کو فوری ڈیٹیکٹ کرتا ہے۔",
    "throughput": "Continuous automated 24/7 colorimetric monitoring",
    "parameters": "Aerobic, Anaerobic, and Pediatric blood cultures; CSF & Synovial fluid sterility testing"
  },
  {
    "sno": 15,
    "name": "Bact Alert 3D (Incubator)",
    "model": "Blood C/s-Fully Automated",
    "serialNo": "111IR8632",
    "manufacturer": "Bact Alert",
    "status": "RENTAL",
    "disciplineEn": "Automated Microbiology Incubation",
    "disciplineUr": "بیکٹ الرٹ 3D خودکار انکیوبیٹر",
    "fullTitleEn": "bioMérieux BacT/ALERT 3D Automated Microbial Detection System (Incubator)",
    "fullTitleUr": "بایو میریو بیکٹ الرٹ 3D خودکار کلچر انکیوبیٹر یونٹ",
    "descEn": "Specialized temperature-controlled incubation rack featuring individual sensor cells that alert technologists the exact moment pathogen growth is initiated.",
    "descUr": "درجہ حرارت کنٹرولڈ انکیوبیٹر جس میں ہر بوتل کے لیے الگ سینسر موجود ہے جو جراثیم ظاہر ہوتے ہی خودکار الارم جاری کرتا ہے۔",
    "throughput": "Dual-rack capacity for simultaneous high-volume culture bottles",
    "parameters": "Continuous automated agitation and computerized growth curve analytics"
  }
];

export function getAllLabInstruments(): LabInstrument[] {
  return LAB_INSTRUMENTS_DATA
}

export function getInstrumentsByDiscipline(discipline: string): LabInstrument[] {
  return LAB_INSTRUMENTS_DATA.filter((i) => i.disciplineEn.toLowerCase().includes(discipline.toLowerCase()))
}
