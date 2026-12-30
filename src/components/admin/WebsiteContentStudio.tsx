'use client'

import React, { useState, useEffect, useMemo, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  LayoutTemplate,
  Home,
  Users,
  Stethoscope,
  Building,
  HeartHandshake,
  FileSpreadsheet,
  Settings,
  AlertTriangle,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Save,
  Search,
  CalendarClock,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Globe,
  Layers,
  MapPin,
  Phone,
  Clock,
  Activity,
  Check,
  FileText,
  RefreshCw,
  FolderTree,
  Navigation,
  FileDown,
  Heart,
  Baby,
  Ambulance,
  PhoneCall,
  ChevronDown,
  ChevronRight,
  Moon,
  Sun,
  Shield,
  Mail,
  Share2,
  Compass,
  Eye,
  ListFilter,
  HelpCircle,
  Edit3,
  X,
  Sliders,
  Bookmark,
  BookOpen,
  UserCheck,
  Award,
  Info,
  HeartPulse,
  Plus,
  PlusCircle,
  Calendar,
  Camera,
  Image as ImageIcon,
  Trash2,
  Copy,
  ChevronUp,
  Smartphone,
  Tablet,
  Monitor,
  RotateCcw,
  PanelLeftClose,
  PanelLeftOpen,
  Download,
  Upload,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Briefcase,
  Newspaper,
  LogOut,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeApiFetch, getStaffAuthBearerHeaders } from '@/lib/api-client'
import { AdminDashboardTabs } from '@/payload/components/AdminDashboardTabs'
import { DOCTORS_DATA, type Doctor } from '@/lib/data/doctors'
import { DEPARTMENTS_DATA, type Department } from '@/lib/data/departments'
import { SERVICES_DATA, type ClinicalService } from '@/lib/data/services'
import {
  DEFAULT_CAREER_SECTIONS,
  DEFAULT_NEWS_SECTIONS,
  DEFAULT_ABOUT_SECTIONS,
  DEFAULT_CAREER_BLOCK_ORDER,
  DEFAULT_NEWS_BLOCK_ORDER,
  normalizeCareerBlockOrder,
  normalizeNewsBlockOrder,
  normalizeImagePosition,
  normalizeImageSize,
  normalizeCareerHeaderLogoMode,
  normalizeCareerHeaderLogoPosition,
  normalizeCareerHeaderLogoSize,
  resolveGalleryImages,
  type CareerPageBlockId,
  type NewsPageBlockId,
  type DynamicCmsSection,
  type StudioGalleryImage,
  type StudioImagePosition,
  type StudioImageSize,
  type CareerHeaderLogoMode,
  type CareerHeaderLogoPosition,
  type CareerHeaderLogoSize,
} from '@/lib/cms/dynamic-sections'
import { IMPACT_METRICS } from '@/lib/data/impact'
import { CAMPUS_BLOCKS, MAIN_HOSPITAL_FACILITY, type CampusBlock } from '@/lib/data/locations'
import { HOSPITAL_CONFIG } from '@/lib/business-logic/hospital-config'
import { HOSPITAL_ROOM_LOCATIONS, normalizeLocationCode } from '@/lib/business-logic/schedule-status-and-labels'
import { StudioImageEditor } from '@/components/admin/StudioImageEditor'
import { StudioGalleryEditor } from '@/components/admin/StudioGalleryEditor'
import { ImagePositionPicker } from '@/components/admin/ImagePositionPicker'
import { PageLayoutBlueprint } from '@/components/admin/PageLayoutBlueprint'
import { AppointmentsContentEditor } from '@/components/admin/AppointmentsContentEditor'
import { StaffSecurityManager } from '@/components/admin/StaffSecurityManager'
import { StudioCommandPalette, type CommandPaletteItem } from '@/components/admin/StudioCommandPalette'
import {
  DEFAULT_APPT_STEPS,
  DEFAULT_APPT_SPECIALTIES,
  DEFAULT_APPT_TIMINGS,
  type ApptStepItem,
  type ApptSpecialtyItem,
  type ApptTimingRow,
} from '@/components/appointments/AppointmentsPageLive'
import { MANAGEMENT_LEADERSHIP, type ManagementSectionsData, type ManagementLeader } from '@/lib/data/management'
import { getCategoryDefaultAvatar } from '@/lib/cms/avatars'
import { publishLiveStudioSnapshot } from '@/lib/cms/live-studio-client'
import {
  NAV_ITEMS,
  DOCTOR_SPECIALTIES_NAV,
  SERVICES_DROPDOWN_OPTIONS,
  HOME_SERVICES_DROPDOWN_OPTIONS,
} from '@/components/navigation/Header'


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
  imageUrl?: string | null
  imagePosition?: StudioImagePosition
  imageSize?: StudioImageSize
  images?: StudioGalleryImage[]
}

export const DEFAULT_STUDIO_NEWS_ARTICLES: StudioNewsArticle[] = [
  {
    id: 'news-art-1',
    titleEn: 'Free Mega Diabetes & Eye Screening Camp This Sunday',
    titleUr: 'اتوار کو رازی ہسپتال میں مفت شوگر و امراض چشم کا میگا کیمپ',
    excerptEn: 'Free fasting blood sugar, HbA1c screening, fundoscopy eye check-ups, and complimentary medications for deserving patients.',
    excerptUr: 'مفت شوگر ٹیسٹ، بینائی کا معائنہ، اور ڈاکٹروں کے مشورے کے ساتھ مفت ادویات کی فراہمی۔',
    category: 'community',
    categoryLabelEn: 'Free Medical Camp',
    categoryLabelUr: 'مفت طبی کیمپ',
    publishedAt: '2026-10-12T00:00:00.000Z',
    isActive: true,
  },
  {
    id: 'news-art-2',
    titleEn: 'Installation of New High-Resolution Ultrasound & Color Doppler Unit',
    titleUr: 'جدید فور ڈی الٹراساؤنڈ اور کلر ڈوپلر مشین کی تنصیب',
    excerptEn: 'Raazi Radiology suite upgraded with modern Japanese ultrasound imaging for high-precision fetal and vascular diagnostics.',
    excerptUr: 'ریڈیالوجی ڈیپارٹمنٹ میں جدید جاپانی الٹراساؤنڈ مشین نصب، مریضوں کو اسی دن رپورٹ فراہم کی جائے گی۔',
    category: 'hospital_news',
    categoryLabelEn: 'Hospital Infrastructure',
    categoryLabelUr: 'ہسپتال کی ترقی',
    publishedAt: '2026-09-28T00:00:00.000Z',
    isActive: true,
  },
  {
    id: 'news-art-3',
    titleEn: 'Seasonal Dengue Prevention & 24/7 Platelet Testing',
    titleUr: 'ڈینگی وائرس سے بچاؤ اور ۲۴ گھنٹے سی بی سی و پلیٹ لیٹس مانیٹرنگ',
    excerptEn: 'Emergency fever desk activated with automated cell counters and subsidized dengue testing.',
    excerptUr: 'رازی لیب میں ڈینگی این ایس ۱ اور پلیٹ لیٹس کے فوری ٹیسٹ کی چوبیس گھنٹے خصوصی سہولت۔',
    category: 'health_tips',
    categoryLabelEn: 'Health Advisory',
    categoryLabelUr: 'صحت عامہ کی آگاہی',
    publishedAt: '2026-09-15T00:00:00.000Z',
    isActive: true,
  },
]

export type StudioTab =
  | 'home'
  | 'doctors'
  | 'departments'
  | 'services'
  | 'emergency'
  | 'facilities'
  | 'external_links'
  | 'settings'
  | 'pages'
  | 'careers'
  | 'news'
  | 'footer'
  | 'management'
  | 'about'
  | 'contact'
  | 'donate'
  | 'patient_guide'
  | 'impact'
  | 'licenses'
  | 'locations'
  | 'eservices'
  | 'timings'
  | 'appointments'
  | 'portal'
  | 'gallery'
  | 'legal'
  | 'staff_security'

const ALL_PUBLIC_PAGES = [
  { path: '/', label: 'Home Page', category: 'Core' },
  { path: '/doctors', label: 'Consultants Directory', category: 'Clinical' },
  { path: '/departments', label: 'Departments & Specialties', category: 'Clinical' },
  { path: '/services', label: 'Hospital Services Catalog', category: 'Clinical' },
  { path: '/emergency', label: '24/7 Emergency (R-5, R-6, R-10)', category: 'Emergency' },
  { path: '/locations', label: 'Campus Blocks & Wayfinding', category: 'Campus' },
  { path: '/doctor-timings', label: 'Doctor OPD Timings Directory', category: 'Clinical' },
  { path: '/patient-guide', label: 'Patient Guide & Inpatient Rules', category: 'Patients' },
  { path: '/appointments', label: 'Online Appointment Booking', category: 'Patients' },
  { path: '/portal', label: 'Patient Digital Portal', category: 'Patients' },
  { path: '/gallery', label: 'Clinical Media Gallery', category: 'Campus' },
  { path: '/licenses', label: 'PHC Licenses & Accreditations', category: 'Institutional' },
  { path: '/about', label: 'About Al-Khidmat Raazi Hospital', category: 'Institutional' },
  { path: '/management', label: 'Hospital Management & Board', category: 'Institutional' },
  { path: '/impact', label: '20 Years Humanitarian Impact', category: 'Impact' },
  { path: '/donate', label: 'Alkhidmat Zakat & Donation Fund', category: 'Impact' },
  { path: '/career', label: 'Careers & Medical Residencies', category: 'Institutional' },
  { path: '/news', label: 'Hospital News & Clinical Articles', category: 'Institutional' },
  { path: '/contact', label: 'Contact & Reception Directory', category: 'Campus' },
  { path: '/legal/privacy', label: 'Patient Privacy Policy', category: 'Legal' },
  { path: '/legal/terms', label: 'Website Terms of Service', category: 'Legal' },
  { path: '/legal/medical-disclaimer', label: 'Medical Information Disclaimer', category: 'Legal' },
  { path: '/legal/patient-rights', label: 'Patient Rights & Responsibilities', category: 'Legal' },
  { path: '/legal/complaints', label: 'Patient Complaints Procedure', category: 'Legal' },
  { path: '/legal/accessibility', label: 'Web Accessibility Statement', category: 'Legal' },
]

const STORAGE_KEY = 'raazi_content_studio_draft_v2'

function ContentStudioInner() {
  const searchParams = useSearchParams()
  const initialTabParam = searchParams.get('tab') as StudioTab | null

  const [activeTab, setActiveTab] = useState<StudioTab>(
    initialTabParam &&
      ['home', 'doctors', 'departments', 'services', 'emergency', 'facilities', 'external_links', 'settings', 'pages', 'careers', 'news', 'footer', 'management', 'about', 'contact', 'donate', 'patient_guide', 'impact', 'licenses', 'locations', 'eservices', 'timings', 'appointments', 'portal', 'gallery', 'legal', 'staff_security'].includes(initialTabParam)
      ? initialTabParam
      : 'home'
  )
  const [previewLanguage, setPreviewLanguage] = useState<'en' | 'ur'>('en')
  const [viewMode, setViewMode] = useState<'form' | 'preview'>('form')
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')
  const isUrdu = previewLanguage === 'ur'

  // Toast / Save State
  const [saving, setSaving] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [toastType, setToastType] = useState<'success' | 'error'>('success')
  const [isDirty, setIsDirty] = useState(false)
  const [dirtyCount, setDirtyCount] = useState(0)

  // Search & Filter States
  const [sidebarSearch, setSidebarSearch] = useState('')
  const [doctorSearch, setDoctorSearch] = useState('')
  const [doctorDepartmentFilter, setDoctorDepartmentFilter] = useState('all')
  const [doctorPilotFilter, setDoctorPilotFilter] = useState<'all' | 'pilot' | 'whatsapp'>('all')
  const [serviceCategoryFilter, setServiceCategoryFilter] = useState('all')
  const [showPagesDirectory, setShowPagesDirectory] = useState(false)

  // ═══════════════════════════════════════════════════════════════════════════
  // EDITABLE DATA LISTS (Pre-filled from authoritative sources)
  // ═══════════════════════════════════════════════════════════════════════════
  const [doctorsList, setDoctorsList] = useState<Doctor[]>(DOCTORS_DATA)
  const [departmentsList, setDepartmentsList] = useState<Department[]>(DEPARTMENTS_DATA)
  const [servicesList, setServicesList] = useState<ClinicalService[]>(SERVICES_DATA)
  const [campusBlocksList, setCampusBlocksList] = useState<CampusBlock[]>(CAMPUS_BLOCKS)

  // Modal / Inline Edit States
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null)
  const [isAddingDoctor, setIsAddingDoctor] = useState(false)
  const [editingDepartmentId, setEditingDepartmentId] = useState<string | null>(null)
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null)
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null)

  // Sidebar & Layout Controls
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [consolesMenuOpen, setConsolesMenuOpen] = useState(false)
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})
  const [doctorSort, setDoctorSort] = useState<'name' | 'dept' | 'room'>('name')
  const [isAddingDepartment, setIsAddingDepartment] = useState(false)
  const [newDeptDraft, setNewDeptDraft] = useState({
    nameEn: '',
    nameUr: '',
    descEn: '',
    headEn: 'Consultant Specialist',
    timingEn: 'Mon – Sat: 8:00 AM – 10:00 PM',
    locationEn: 'Main Hospital Complex',
  })
  const [isAddingService, setIsAddingService] = useState(false)
  const [newServiceDraft, setNewServiceDraft] = useState({
    nameEn: '',
    nameUr: '',
    categoryEn: 'Acute Critical Care',
    plainDescriptionEn: '',
    is247: true,
    locationEn: 'Ground Floor',
  })
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  // New Doctor Draft Form
  const [newDoctorDraft, setNewDoctorDraft] = useState<Partial<Doctor>>({
    name: '',
    nameUr: '',
    specialty: '',
    department: 'Medicine',
    departmentSlug: 'medicine',
    qualifications: 'MBBS, FCPS',
    displayLocationCode: 'OPD-1',
    displayLocationName: 'Main OPD Complex',
    displayLocationNameUr: 'مین او پی ڈی کمپلیکس',
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. HOME SECTION STATE (100% Mirroring src/app/[locale]/page.tsx)
  // ═══════════════════════════════════════════════════════════════════════════

  // Section 1: Announcement Banner
  const [bannerActive, setBannerActive] = useState(false)
  const [bannerType, setBannerType] = useState<'info' | 'warning' | 'success'>('info')
  const [bannerTextEn, setBannerTextEn] = useState('')
  const [bannerTextUr, setBannerTextUr] = useState('')
  const [bannerLink, setBannerLink] = useState('')

  // Section 2: Header / Navbar Architecture
  const [topBarPhone, setTopBarPhone] = useState('051 111 122 333')
  const [topBarEmergencyBadgeEn, setTopBarEmergencyBadgeEn] = useState('24/7 Emergency')
  const [topBarEmergencyBadgeUr, setTopBarEmergencyBadgeUr] = useState('۲۴/۷ ایمرجنسی')
  const [topBarZakatBadgeEn, setTopBarZakatBadgeEn] = useState('Shariah-Compliant Zakat')
  const [topBarZakatBadgeUr, setTopBarZakatBadgeUr] = useState('شریعہ کے مطابق زکوٰۃ فنڈ')

  // ── Comprehensive Navigation Architecture States ──
  const [navActiveSubTab, setNavActiveSubTab] = useState<'primary' | 'specialties' | 'clinical' | 'homeservices' | 'portal' | 'drawer' | 'bottom'>('primary')

  const [navPrimaryItems, setNavPrimaryItems] = useState([
    { key: 'home', labelEn: 'Home', labelUr: 'مرکز', href: '/', badge: '', enabled: true },
    { key: 'doctors', labelEn: 'Consultants', labelUr: 'کنسلٹنٹس', href: '/doctors', badge: '', enabled: true },
    { key: 'services', labelEn: 'Services', labelUr: 'طبی خدمات', href: '/services', badge: '', enabled: true },
    { key: 'portal', labelEn: 'Patient Portal', labelUr: 'مریض پورٹل', href: '/portal', badge: '', enabled: true },
    { key: 'homeservices', labelEn: 'Home Services', labelUr: 'گھریلو سہولیات', href: '/e-services', badge: '', enabled: true },
    { key: 'career', labelEn: 'Careers', labelUr: 'کیریئرز', href: '/career', badge: '', enabled: true },
    { key: 'appointments', labelEn: 'Book Appointment', labelUr: 'اپوائنٹمنٹ بک کریں', href: '/appointments', badge: 'Quick', enabled: true },
    { key: 'emergency', labelEn: '24/7 Emergency', labelUr: 'ایمرجنسی ۲۴/۷', href: '/emergency', badge: '24/7', enabled: true },
    { key: 'lab_reports', labelEn: 'Online Lab Reports', labelUr: 'آن لائن لیب رپورٹ', href: 'http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx', badge: 'HMIS', enabled: true },
    { key: 'donate', labelEn: 'Donate / Zakat', labelUr: 'عطیات و زکوٰۃ', href: '/donate', badge: '', enabled: true },
  ])

  const [specialtiesNavList, setSpecialtiesNavList] = useState([
    { slug: 'Cardiology', labelEn: 'Cardiology', labelUr: 'امراض قلب', enabled: true },
    { slug: 'Peads', labelEn: 'Paediatrics & NICU', labelUr: 'امراض اطفال', enabled: true },
    { slug: 'Obs & Gyane', labelEn: 'Obs & Gynaecology', labelUr: 'امراض نسواں و زچگی', enabled: true },
    { slug: 'General Surgery', labelEn: 'General & Laparoscopic Surgery', labelUr: 'جنرل سرجری', enabled: true },
    { slug: 'Orthopedic', labelEn: 'Orthopaedics & Trauma', labelUr: 'ہڈی و جوڑ', enabled: true },
    { slug: 'Medicine', labelEn: 'Internal Medicine', labelUr: 'شعبہ میڈیسن', enabled: true },
    { slug: 'Ophthalmology', labelEn: 'Ophthalmology (Eye)', labelUr: 'امراض چشم', enabled: true },
    { slug: 'ENT', labelEn: 'ENT (Ear, Nose, Throat)', labelUr: 'کان ناک گلا', enabled: true },
    { slug: 'Urology', labelEn: 'Urology', labelUr: 'یورالوجی', enabled: true },
    { slug: 'Gastroenterology', labelEn: 'Gastroenterology', labelUr: 'معدہ و جگر', enabled: true },
    { slug: 'Neurology', labelEn: 'Neurology & Neurosurgery', labelUr: 'امراض دماغ و اعصاب', enabled: true },
    { slug: 'Dermatology', labelEn: 'Dermatology', labelUr: 'امراض جلد', enabled: true },
    { slug: 'Dentistry', labelEn: 'Dentistry', labelUr: 'ڈینٹل سرجری', enabled: true },
    { slug: 'Physiotherapy', labelEn: 'Physiotherapy & Rehab', labelUr: 'فزیوتھراپی', enabled: true },
    { slug: 'Psychiatry', labelEn: 'Psychiatry & Psychology', labelUr: 'نفسیات', enabled: true },
    { slug: 'Radiology', labelEn: 'Radiology & Imaging', labelUr: 'ریڈیالوجی', enabled: true },
  ])

  const [clinicalServicesDropdown, setClinicalServicesDropdown] = useState([
    {
      href: '/emergency',
      labelEn: '24/7 Emergency',
      labelUr: 'ایمرجنسی سروس ۲۴/۷',
      descEn: 'Acute trauma, resuscitation & emergency care',
      descUr: 'چوبیس گھنٹے ہنگامی طبی امداد اور ٹراما نگہداشت',
      badge: '24/7',
    },
    {
      href: '/services/diagnostic-centre',
      labelEn: 'Diagnostic Pathology & Labs',
      labelUr: 'تشخیصی پیتھالوجی لیب ۲۴/۷',
      descEn: 'Automated 2-hr results, X-Ray, Ultrasound & Echo',
      descUr: 'خودکار لیب ٹیسٹ، ڈیجیٹل ایکسرے اور الٹراساؤنڈ',
      badge: '24/7',
    },
    {
      href: '/services/radiology',
      labelEn: 'Radiology & Imaging',
      labelUr: 'ریڈیالوجی و میڈیکل امیجنگ',
      descEn: 'Digital X-ray, obstetric & color Doppler ultrasound',
      descUr: 'ڈیجیٹل ایکسرے، کلر ڈوپلر اور الٹراساؤنڈ سروسز',
      badge: 'Imaging',
    },
    {
      href: '/services/pharmacy',
      labelEn: '24/7 Clinical Pharmacy',
      labelUr: '۲۴/۷ کلینیکل فارمیسی',
      descEn: 'Verified temperature-controlled medications',
      descUr: 'مستند ادویات اور فارماسسٹ کی زیر نگرانی ترسیل',
      badge: '24/7',
    },
  ])

  const [homeServicesDropdown, setHomeServicesDropdown] = useState([
    {
      href: 'https://wa.me/923011106666',
      labelEn: 'Home Sampling',
      labelUr: 'ہوم سیمپلنگ',
      subtextEn: 'WhatsApp: 0301-1106666',
      subtextUr: 'واٹس ایپ: 0301-1106666',
    },
    {
      href: 'https://wa.me/923011106666',
      labelEn: 'Medicine Home Delivery',
      labelUr: 'ادویات کی ہوم ڈلیوری',
      subtextEn: 'WhatsApp: 0301-1106666',
      subtextUr: 'واٹس ایپ: 0301-1106666',
    },
    {
      href: 'tel:031111100330',
      labelEn: 'Raazi Diagnostics Hotline',
      labelUr: 'رازی ڈائیگنوسٹکس ہاٹ لائن',
      subtextEn: '03111-1100330 Ext 365',
      subtextUr: '03111-1100330 ایکسٹینشن ۳۶۵',
    },
  ])

  const [patientPortalNavItems, setPatientPortalNavItems] = useState([
    { href: '/portal', labelEn: 'Patient Portal Dashboard', labelUr: 'پورٹل ڈیش بورڈ' },
    { href: 'http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx', labelEn: 'Online Lab Reports Portal', labelUr: 'آن لائن لیب رپورٹ پورٹل' },
    { href: '/appointments', labelEn: 'Book Appointment / Token Desk', labelUr: 'اپوائنٹمنٹ و ٹوکن رہنمائی' },
    { href: '/patient-guide', labelEn: 'Patient & Visitor Guide', labelUr: 'ہسپتال آمد سے قبل رہنمائی' },
    { href: '/legal/patient-rights', labelEn: 'Patient Rights & Charter', labelUr: 'مریض کے حقوق اور چارٹر' },
    { href: '/legal/complaints', labelEn: 'Complaints & Feedback', labelUr: 'شکایات و آراء سیل' },
  ])

  const [hospitalOverviewNavItems, setHospitalOverviewNavItems] = useState([
    { href: '/about', labelEn: 'About Al-Khidmat Raazi', labelUr: 'ہمارے بارے میں (ویژن و مشن)' },
    { href: '/management', labelEn: 'Our Management', labelUr: 'ہماری انتظامیہ' },
    { href: '/locations', labelEn: 'Campus Locations & Map (R-1 to R-10)', labelUr: 'کیمپس بلاکس و لوکیشن نقشہ' },
    { href: '/departments', labelEn: 'Clinical Departments Directory', labelUr: 'طبی شعبہ جات ڈائریکٹری' },
    { href: '/career', labelEn: 'Careers & Opportunities', labelUr: 'کیریئر و ملازمت کے مواقع' },
    { href: '/contact', labelEn: 'Contact & Emergency Helpline', labelUr: 'رابطہ و ایمرجنسی ہاٹ لائن' },
    { href: '/impact', labelEn: 'Impact & Vision 2030', labelUr: 'امپیکٹ رپورٹ و ویژن ۲۰۳۰' },
    { href: '/gallery', labelEn: 'Clinical Photo Gallery', labelUr: 'طبی فوٹو گیلری' },
    { href: '/doctor-timings', labelEn: 'Doctor Timings Roster', labelUr: 'معالجین شیڈول و اوقات' },
    { href: '/licenses', labelEn: 'Licenses & Accreditations', labelUr: 'لائسنس اور منظوری' },
    { href: '/news', labelEn: 'News & Media Updates', labelUr: 'خبریں اور پریس ریلیز' },
  ])

  const [mobileBottomNavItems, setMobileBottomNavItems] = useState([
    { id: 'home', labelEn: 'Home', labelUr: 'مرکز', href: '/' },
    { id: 'consultants', labelEn: 'Consultants', labelUr: 'کنسلٹنٹس', href: '/doctors' },
    { id: 'services', labelEn: 'Services', labelUr: 'طبی خدمات', href: '/services' },
    { id: 'portal', labelEn: 'Patient Portal', labelUr: 'مریض پورٹل', href: '/portal' },
    { id: 'homeservices', labelEn: 'Home Services', labelUr: 'ہوم سروسز', href: '/e-services' },
  ])

  // ── Additional Public Pages States ──
  const [contactEmergencyPhone, setContactEmergencyPhone] = useState('051 111 122 333')
  const [contactReceptionPhone, setContactReceptionPhone] = useState('051 441 7711')
  const [contactGoogleMapsUrl, setContactGoogleMapsUrl] = useState('https://maps.google.com/?q=Alkhidmat+Raazi+Hospital+Rawalpindi')
  const [contactOpdHoursEn, setContactOpdHoursEn] = useState('Monday to Saturday: 8:00 AM – 10:00 PM (+ Sunday Clinics)')
  const [contactOpdHoursUr, setContactOpdHoursUr] = useState('پیر تا ہفتہ: صبح ۸ تا رات ۱۰ بجے (مع اتوار سپیشلسٹ کلینک)')

  const [donateBankTitle, setDonateBankTitle] = useState('Alkhidmat Foundation Raazi Hospital')
  const [donateBankName, setDonateBankName] = useState('Meezan Bank Limited')
  const [donateAccountNo, setDonateAccountNo] = useState('0101-0102456789')
  const [donateIban, setDonateIban] = useState('PK12MEZN0001010102456789')
  const [donateBranchCode, setDonateBranchCode] = useState('0101 (Chandni Chowk Rawalpindi Branch)')
  const [donateZakatStatementEn, setDonateZakatStatementEn] = useState('100% Shariah-Compliant Zakat Fund strictly segregated for verified deserving and destitute patients.')
  const [donateZakatStatementUr, setDonateZakatStatementUr] = useState('۱۰۰٪ شریعہ کے مطابق زکوٰۃ فنڈ جو صرف تصدیق شدہ مستحق اور نادار مریضوں کے علاج پر خرچ کیا جاتا ہے۔')
  const [donateAlkhidmatPortalUrl, setDonateAlkhidmatPortalUrl] = useState('https://alkhidmat.org/donate')

  const [timingsHeaderNoteEn, setTimingsHeaderNoteEn] = useState('Consultant OPD schedules are reconciled with live hospital roster and subject to emergency on-call rotations.')
  const [timingsHeaderNoteUr, setTimingsHeaderNoteUr] = useState('کنسلٹنٹ او پی ڈی شیڈول ہسپتال کے لائیو روسٹر کے مطابق ہے اور ایمرجنسی کال کے تحت تبدیل ہو سکتا ہے۔')
  const [timingsSundayNoticeEn, setTimingsSundayNoticeEn] = useState('Specialist OPD clinical consultations and diagnostic services available according to consultant schedule.')
  const [timingsSundayNoticeUr, setTimingsSundayNoticeUr] = useState('ہسپتال میں کنسلٹنٹ معالجین شیڈول کے مطابق دستیاب ہیں۔')

  const [galleryTitleEn, setGalleryTitleEn] = useState('State-of-the-Art Clinical Infrastructure & Operation Theatres')
  const [galleryTitleUr, setGalleryTitleUr] = useState('جدید ترین ہسپتال انفراسٹرکچر اور آپریشن تھیٹرز')
  const [galleryNoticeEn, setGalleryNoticeEn] = useState('All photography complies with strict patient privacy standards and healthcare photography ethics.')
  const [galleryNoticeUr, setGalleryNoticeUr] = useState('تمام تصاویر مریضوں کے پرائیویسی حقوق اور طبی اخلاقیات کے مطابق لی گئی ہیں۔')

  // Section 3: Hero Section
  const [heroEyebrowEn, setHeroEyebrowEn] = useState('Welcome to Al-Khidmat Raazi Hospital Rawalpindi.')
  const [heroEyebrowUr, setHeroEyebrowUr] = useState('الخدمت رازی ہسپتال راولپنڈی میں خوش آمدید')
  const [missionHeadlineEn, setMissionHeadlineEn] = useState('To provide quality healthcare services at an affordable cost (not for profit)')
  const [missionHeadlineUr, setMissionHeadlineUr] = useState('۲۰ سالہ قابلِ اعتماد شفا، جدید سرجری اور شریعہ کے مطابق زکوٰۃ نگہداشت')
  const [visionStatementEn, setVisionStatementEn] = useState('A 250-bed tertiary care healthcare landmark on Chandni Chowk, Satellite Town, delivering compassionate clinical excellence to every patient regardless of financial means.')
  const [visionStatementUr, setVisionStatementUr] = useState('چاندنی چوک سیٹلائٹ ٹاؤن راولپنڈی میں ۲۵۰ بستروں پر مشتمل جدید تدریسی ہسپتال جہاں مالی حیثیت سے قطع نظر ہر مریض کو اعلیٰ ترین علاج فراہم کیا جاتا ہے۔')
  const [primaryCtaLabelEn, setPrimaryCtaLabelEn] = useState('Learn More')
  const [primaryCtaLabelUr, setPrimaryCtaLabelUr] = useState('مزید معلومات')
  const [primaryCtaUrl, setPrimaryCtaUrl] = useState('/about')
  const [secondaryCtaLabelEn, setSecondaryCtaLabelEn] = useState('Our Management')
  const [secondaryCtaLabelUr, setSecondaryCtaLabelUr] = useState('ہماری انتظامیہ')
  const [secondaryCtaUrl, setSecondaryCtaUrl] = useState('/management')

  // Section 4: Fast Doctor Search & Symptom Triage Bar
  const [searchPlaceholderEn, setSearchPlaceholderEn] = useState('Search verified consultants by doctor name, specialty, or condition...')
  const [searchPlaceholderUr, setSearchPlaceholderUr] = useState('ڈاکٹر کا نام، شعبہ یا بیماری لکھ کر تلاش کریں...')
  const [symptomTags, setSymptomTags] = useState<string[]>([
    'Heart / دل',
    'Child / بچے',
    'Skin / جلد',
    'Diabetes / شوگر',
    'Bones / ہڈی',
    'Teeth / دانت',
    'Kidney / گردہ',
  ])

  // Section 5: Hero Media Carousel & Video
  const [heroVideoEmbedId, setHeroVideoEmbedId] = useState('0c7_AwrUvZk')
  const [slideAutoAdvanceSeconds, setSlideAutoAdvanceSeconds] = useState(5)
  const DEFAULT_CAROUSEL_SLIDES = [
    { id: 0, titleEn: 'Official Video Introduction', titleUr: 'ہسپتال کا تعارفی ویڈیو', descEn: 'YouTube video plays for full duration, then advances automatically.', descUr: 'مکمل ویڈیو چلنے کے بعد اگلی سلائیڈ پر منتقل ہوگا', image: '' },
    { id: 1, titleEn: 'Gate 1 Main Reception & Bay', titleUr: 'گیٹ نمبر ۱ مین استقبالیہ', descEn: 'Modern outpatient entrance, triage counters, and ambulance reception.', descUr: 'او پی ڈی کا مرکزی راستہ اور ایمبولینس کاؤنٹر', image: '/media/gallery/raazi-hospital-main-entry.webp' },
    { id: 2, titleEn: 'Block R-5: Gynecology & Maternity', titleUr: 'بلاک R-5: شعبہ امراض نسواں', descEn: 'Exterior facade, dedicated emergency triage and trauma drop-off.', descUr: 'ہسپتال کی بیرونی عمارت اور ایمرجنسی کاؤنٹر', image: '/media/gallery/raazi-hospital-exterior-facade.webp' },
    { id: 3, titleEn: 'Block R-6: Modular Operation Theaters', titleUr: 'بلاک R-6: ماڈیولر آپریشن تھیٹر', descEn: 'Laminar airflow surgical theaters with C-Arm and laparoscopic towers.', descUr: 'جدید ترین جراحی تھیٹرز', image: '/media/gallery/raazi-operation-theatre-surgical-suite.webp' },
    { id: 4, titleEn: 'Block R-10: Neonatal ICU (NICU)', titleUr: 'بلاک R-10: این آئی سی یو', descEn: 'Neonatal intensive care units with infant ventilators and phototherapy.', descUr: 'نوزائیدہ بچوں کا انتہائی نگہداشت یونٹ', image: '/media/gallery/raazi-neonatal-incubator-suite.webp' },
  ]
  const [carouselSlides, setCarouselSlides] = useState(DEFAULT_CAROUSEL_SLIDES)

  // Section 6: Featured Consultants (The 8 live homepage consultant slugs)
  const [featuredDoctorSlugs, setFeaturedDoctorSlugs] = useState<string[]>([
    'usman-zafar',
    'muhammad-abdul-wahab',
    'muhammad-saifullah-qureshi',
    'abdul-manan-medicine',
    'riaz-anwar-bashir',
    'khalil-ahmad',
    'madiha-maryum-azam',
    'muhammad-saqib-butt',
  ])

  // Section 7: Humanitarian & Clinical Impact (Authoritative 8 Metrics from live homepage)
  const [metric1Value, setMetric1Value] = useState('90,027')
  const [metric1LabelEn, setMetric1LabelEn] = useState('Safe deliveries')
  const [metric1LabelUr, setMetric1LabelUr] = useState('محفوظ ولادتیں')
  const [metric1DescEn, setMetric1DescEn] = useState('Total safe deliveries conducted by consultant obstetricians since inception with zero financial barriers.')

  const [metric2Value, setMetric2Value] = useState('11,838.5M')
  const [metric2LabelEn, setMetric2LabelEn] = useState('Subsidy')
  const [metric2LabelUr, setMetric2LabelUr] = useState('سبسڈی')
  const [metric2DescEn, setMetric2DescEn] = useState('Cost-difference subsidy provided to patients compared to commercial private healthcare tariffs.')

  const [metric3Value, setMetric3Value] = useState('702,690')
  const [metric3LabelEn, setMetric3LabelEn] = useState('Annual clinical services')
  const [metric3LabelUr, setMetric3LabelUr] = useState('سالانہ طبی خدمات')
  const [metric3DescEn, setMetric3DescEn] = useState('Medical consultations, surgeries, diagnostic tests, and emergency interventions in 2024-2025.')

  const [metric4Value, setMetric4Value] = useState('43,580')
  const [metric4LabelEn, setMetric4LabelEn] = useState('Monthly Consultations')
  const [metric4LabelUr, setMetric4LabelUr] = useState('ماہانہ او پی ڈی معائنے')
  const [metric4DescEn, setMetric4DescEn] = useState('Specialist consultations conducted across clinical departments and specialized OPD suites')

  const [metric5Value, setMetric5Value] = useState('20,514+ / mo')
  const [metric5LabelEn, setMetric5LabelEn] = useState('Diagnostic Lab Tests')
  const [metric5LabelUr, setMetric5LabelUr] = useState('تشخیصی لیبارٹری ٹیسٹ')

  const [metric6Value, setMetric6Value] = useState('9,743+')
  const [metric6LabelEn, setMetric6LabelEn] = useState('Ultrasound & X-Ray / Month')
  const [metric6LabelUr, setMetric6LabelUr] = useState('ماہانہ الٹراساؤنڈ و ایکسرے')

  const [metric7Value, setMetric7Value] = useState('17,017 Patients')
  const [metric7LabelEn, setMetric7LabelEn] = useState('PWF Free / Subsidized Patients')
  const [metric7LabelUr, setMetric7LabelUr] = useState('مفت یا رعایتی علاج کے مستحقین')

  const [metric8Value, setMetric8Value] = useState('30.9M PKR / Year')
  const [metric8LabelEn, setMetric8LabelEn] = useState('Patient Welfare Direct Subsidy')
  const [metric8LabelUr, setMetric8LabelUr] = useState('براہ راست مریض ویلفیئر اخراجات')

  const [impactReportPdfUrl, setImpactReportPdfUrl] = useState('/documents/raazi-impact-report-2024.pdf')

  // Section 8: Doorstep Patient Care / Home Services (3 Live Cards)
  const [homeServicesHeadingEn, setHomeServicesHeadingEn] = useState('Healthcare at Your Doorstep')
  const [homeServicesHeadingUr, setHomeServicesHeadingUr] = useState('گھر کی دہلیز پر طبی سہولیات')
  const [doorstepCards, setDoorstepCards] = useState([
    {
      id: 'elab',
      tagEn: 'Raazi E-Lab',
      tagUr: 'رازی ای-لیب',
      titleEn: 'Home Sampling',
      titleUr: 'ہوم سیمپلنگ',
      descEn: 'Certified phlebotomists collect lab samples from your residence with sterile hospital cold-chain standards.',
      descUr: 'ماہر فلیبوٹومسٹ آپ کے گھر سے خون اور دیگر ٹیسٹوں کے نمونے محفوظ طریقے سے حاصل کرتے ہیں۔',
      whatsapp: '0301-1106666',
      image: '/media/gallery/raazi-hospital-main-entry.webp',
    },
    {
      id: 'pharmacy',
      tagEn: 'Raazi E-Pharmacy',
      tagUr: 'رازی ای-فارمیسی',
      titleEn: 'Medicine Home Delivery',
      titleUr: 'ادویات کی ہوم ڈلیوری',
      descEn: 'Genuine, temperature-controlled medications dispensed by licensed clinical pharmacists directly to your home.',
      descUr: 'مستند اور تصدیق شدہ ادویات کی گھر پر محفوظ ترسیل',
      whatsapp: '0301-1106666',
      image: '/media/gallery/raazi-hospital-exterior-facade.webp',
    },
    {
      id: 'diagnostic',
      tagEn: 'Raazi Diagnostics',
      tagUr: 'رازی ڈائیگنوسٹکس',
      titleEn: 'Diagnostic Tele-Assistance',
      titleUr: 'تشخیصی رہنمائی و رابطہ',
      descEn: 'Clinical triage, test preparation guidance, and diagnostic appointment coordination.',
      descUr: 'رپورٹس کی تشریح اور ہسپتال اپائنٹمنٹ میں رہنمائی۔',
      phone: '03111-1100330 Ext: 365',
      whatsapp: '0301-1106666',
      image: '/media/gallery/raazi-operation-theatre-surgical-suite.webp',
    },
  ])

  // Section 9: Footer & Accreditation
  const [phcBadgeImage, setPhcBadgeImage] = useState('/media/phc-license-badge.png')

  // Section 10: Trust Pillars
  const [trustPillars, setTrustPillars] = useState([
    {
      id: 'shariah',
      titleEn: 'Shariah-Compliant Care',
      titleUr: 'شریعہ کے مطابق علاج',
      descEn: '100% transparent Zakat & Welfare Fund ensuring no patient is turned away due to financial constraints.',
      descUr: 'مستحق مریضوں کے لیے زکوٰۃ و ویلفیئر فنڈ کی شفاف فراہمی',
    },
    {
      id: 'pmdc',
      titleEn: 'PM&DC Certified Specialists',
      titleUr: 'مستند ماہر کنسلٹنٹس',
      descEn: '150+ recognized consultants and surgeons delivering specialized clinical guidance.',
      descUr: 'پاکستان میڈیکل اینڈ ڈینٹل کونسل سے تصدیق شدہ سینئر ڈاکٹرز',
    },
    {
      id: 'phc',
      titleEn: 'PHC Licensed Hospital',
      titleUr: 'پنجاب ہیلتھ کیئر کمیشن لائسنس یافتہ',
      descEn: 'Punjab Healthcare Commission Category-1 regular license (#39521) ensuring clinical safety.',
      descUr: 'پنجاب ہیلتھ کیئر کمیشن سے کیٹیگری ون باقاعدہ لائسنس یافتہ ادارہ',
    },
    {
      id: 'diagnostics',
      titleEn: 'Automated Diagnostics',
      titleUr: 'جدید خودکار لیبارٹری',
      descEn: '24/7 central pathology laboratory delivering 2-hour automated reports via digital HMIS.',
      descUr: 'جدید ترین خودکار مشینری سے ۲ گھنٹے میں درست رپورٹس کا اجرا',
    },
  ])

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. EMERGENCY STATE
  // ═══════════════════════════════════════════════════════════════════════════
  const [emergencyPhone, setEmergencyPhone] = useState('051 111 122 333')
  const [emergencyLandline, setEmergencyLandline] = useState('051 4417777')
  const [ambulanceHotline, setAmbulanceHotline] = useState('1020')
  const [emergencyBannerActive, setEmergencyBannerActive] = useState(true)
  const [emergencyBannerTextEn, setEmergencyBannerTextEn] = useState('24/7 Red Alert Emergency & Trauma Services are fully operational.')
  const [emergencyBannerTextUr, setEmergencyBannerTextUr] = useState('۲۴/۷ ایمرجنسی، آئی سی یو اور ٹراما سروسز مکمل فعال ہیں۔')

  // Emergency Blocks (R-5, R-6, R-10)
  const [blockR5TitleEn, setBlockR5TitleEn] = useState('Gynae & Obs Emergency Complex')
  const [blockR5TitleUr, setBlockR5TitleUr] = useState('شعبہ امراض نسواں و زچگی ایمرجنسی')
  const [blockR5DescEn, setBlockR5DescEn] = useState('Immediate triage, dedicated labor delivery suites, and emergency cesarean section.')
  const [blockR5DescUr, setBlockR5DescUr] = useState('فوری زچگی کی نگہداشت اور ہنگامی جراحی کی سہولت')
  const [blockR5MapsUrl, setBlockR5MapsUrl] = useState('https://maps.app.goo.gl/9zG2X7qZJgq7pA88A')

  const [blockR6TitleEn, setBlockR6TitleEn] = useState('Adult Emergency & Surgical OT Complex')
  const [blockR6TitleUr, setBlockR6TitleUr] = useState('شعبہ بالغ ایمرجنسی و سرجری تھیٹر')
  const [blockR6DescEn, setBlockR6DescEn] = useState('Multi-bed trauma resuscitation bays, ECG monitors, and immediate surgical triage.')
  const [blockR6DescUr, setBlockR6DescUr] = useState('ای سی جی، ٹراما نگہداشت اور فوری ایمرجنسی آپریشن کی سہولت')
  const [blockR6MapsUrl, setBlockR6MapsUrl] = useState('https://maps.app.goo.gl/wELZFatPjQkPDC1j9')

  const [blockR10TitleEn, setBlockR10TitleEn] = useState('Pediatric & Neonatal Resuscitation (NICU)')
  const [blockR10TitleUr, setBlockR10TitleUr] = useState('نوزائیدہ بچوں کا ہنگامی یونٹ (این آئی سی یو)')
  const [blockR10DescEn, setBlockR10DescEn] = useState('Infant incubators, neonatal mechanical ventilators, and pediatric emergency resuscitation.')
  const [blockR10DescUr, setBlockR10DescUr] = useState('انکیوبیٹرز، نوزائیدہ بچوں کے وینٹی لیٹرز اور ماہر اطفال کی چوبیس گھنٹے دستیابی')
  const [blockR10MapsUrl, setBlockR10MapsUrl] = useState('https://maps.app.goo.gl/kX7pD8mN1qR5fA99B')

  // ═══════════════════════════════════════════════════════════════════════════
  // 7. LAB REPORTS & EXTERNAL LINKS STATE
  // ═══════════════════════════════════════════════════════════════════════════
  const [hmisLabUrl, setHmisLabUrl] = useState('http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx')
  const [donationGatewayUrl, setDonationGatewayUrl] = useState('https://alkhidmat.org/donate')
  const [whatsappTimingsChannelUrl, setWhatsappTimingsChannelUrl] = useState('https://whatsapp.com/channel/0029Vb025tC5fM5RkDWJpQ3w')
  const [whatsappOfficialUrl, setWhatsappOfficialUrl] = useState('https://wa.me/923011106666')

  // ═══════════════════════════════════════════════════════════════════════════
  // 8. SETTINGS STATE (Navbar, Footer, SEO, Theme)
  // ═══════════════════════════════════════════════════════════════════════════
  const [canonicalBaseUrl, setCanonicalBaseUrl] = useState('https://alkhidmatraazi.com')
  const [seoTitleEn, setSeoTitleEn] = useState('Al-Khidmat Raazi Hospital Rawalpindi — 24/7 Specialist Healthcare')
  const [seoTitleUr, setSeoTitleUr] = useState('الخدمت رازی ہسپتال راولپنڈی — چوبیس گھنٹے معیاری علاج')
  const [seoDescEn, setSeoDescEn] = useState('250-bed modern tertiary care hospital on Chandni Chowk, Satellite Town Rawalpindi. PM&DC recognized consultants, 24/7 emergency, automated laboratory, and Shariah Zakat assistance.')
  const [footerMissionEn, setFooterMissionEn] = useState('Delivering compassionate, clinical excellence through modern medical technology and Shariah-compliant Zakat assistance to the people of Rawalpindi and Islamabad.')
  const [footerMissionUr, setFooterMissionUr] = useState('معیاری طبی خدمات مناسب اور بلا منافع لاگت پر فراہم کرنا')
  const [footerVisionEn, setVisionEn] = useState('To be the premier humanitarian teaching hospital, recognized for patient-centered compassion, advanced surgical care, and ethical healthcare leadership.')
  const [footerVisionUr, setVisionUr] = useState('اصولِ اسلام کے عین مطابق معاشرے کو بہترین پیشہ ورانہ طبی سہولیات فراہم کرنے والا ہسپتال۔')

  // 8.3 Contact & Reception Directory
  const [contactAddressEn, setContactAddressEn] = useState('25/24-B-1, Chandni Chowk, Satellite Town, Rawalpindi')
  const [contactAddressUr, setContactAddressUr] = useState('۲۵/۲۴-بی-۱، چاندنی چوک، سیٹلائٹ ٹاؤن، راولپنڈی')
  const [contactUan, setContactUan] = useState('051 111 122 333')
  const [contactEmail, setContactEmail] = useState('info@raazihospital.com.pk')
  const [contactHoursEn, setContactHoursEn] = useState('24 Hours / 7 Days a Week (Round the Clock Care)')
  const [contactHoursUr, setContactHoursUr] = useState('۲۴ گھنٹے / ۷ دن بلا تعطل طبی خدمات')

  // 8.4 Regulatory & Accreditation
  const [phcLicenseNo, setPhcLicenseNo] = useState('39521')
  const [phcLicenseCategory, setPhcLicenseCategory] = useState('Category-1 Regular Hospital')

  // 8.6 Social Channels
  const [socialFacebook, setSocialFacebook] = useState('https://facebook.com/AlkhidmatRaaziHospital')
  const [socialFacebookDiagnostic, setSocialFacebookDiagnostic] = useState('https://facebook.com/RaaziDiagnostic')
  const [socialInstagram, setSocialInstagram] = useState('https://instagram.com/alkhidmatraazi')
  const [socialYoutube, setSocialYoutube] = useState('https://youtube.com/@AlkhidmatRaaziHospital')
  const [socialLinkedin, setSocialLinkedin] = useState('https://linkedin.com/company/alkhidmat-raazi-hospital')
  const [socialTiktok, setSocialTiktok] = useState('https://tiktok.com/@alkhidmatraazi')

  // 9. Extended Public Pages
  // ═══════════════════════════════════════════════════════════════════════════
  // ABOUT PAGE STATE (/about) — 2006 STORY, 250 BEDS, AL-RAZI LEGACY, PHC & SECTIONS
  // ═══════════════════════════════════════════════════════════════════════════
  const [aboutSections, setAboutSections] = useState<DynamicCmsSection[]>(DEFAULT_ABOUT_SECTIONS)
  const [aboutTitleEn, setAboutTitleEn] = useState('Al-Khidmat Raazi Hospital Rawalpindi — At a glance')
  const [aboutTitleUr, setAboutTitleUr] = useState('الخدمت رازی ہسپتال راولپنڈی — ایک نظر میں')
  const [aboutHeritageHeadingEn, setAboutHeritageHeadingEn] = useState('Two Decades of Healing in the Twin Cities')
  const [aboutHeritageHeadingUr, setAboutHeritageHeadingUr] = useState('راولپنڈی و اسلام آباد کے لاکھوں شہریوں کا قابل اعتماد شفا خانہ')
  const [aboutHeritageBodyEn, setAboutHeritageBodyEn] = useState('Named after the legendary physician Abu Bakr Muhammad ibn Zakariyya al-Razi, pioneer of clinical medicine and medical ethics, Raazi Hospital upholds the standard that medicine is a noble trust. Equipped with digital radiology, fully licensed pathology laboratories, modern surgical suites, pediatric incubators, and round-the-clock emergency medical teams, we ensure patients receive care without delay.')
  const [aboutHeritageBodyUr, setAboutHeritageBodyUr] = useState('رازی ہسپتال کا نام نامور مسلم طبیب ابو بکر محمد بن زکریا الرازی کے نام پر رکھا گیا ہے جنہوں نے طب اور اخلاقیات میں انقلابی خدمات انجام دیں۔ ہم اسی جذبے کے تحت راولپنڈی اور ملحقہ علاقوں کے مریضوں کو ہمہ وقت طبی نگہداشت پیش کرتے ہیں۔')
  const [aboutPhcHeadingEn, setAboutPhcHeadingEn] = useState('Punjab Healthcare Commission Certified')
  const [aboutPhcHeadingUr, setAboutPhcHeadingUr] = useState('پنجاب ہیلتھ کیئر کمیشن سے منظور شدہ')
  const [aboutHeroImage, setAboutHeroImage] = useState('/media/gallery/raazi-hospital-main-entry.webp')
  const [careerTitleEn, setCareerTitleEn] = useState('Careers at Al-Khidmat Raazi Hospital')
  const [careerTitleUr, setCareerTitleUr] = useState('الخدمت رازی ہسپتال میں کیریئر کے مواقع')
  const [careerExcerptEn, setCareerExcerptEn] = useState('Join our mission of compassionate, high-standard patient care. Explore clinical and administrative career opportunities at Al-Khidmat Raazi Hospital Rawalpindi.')
  const [careerExcerptUr, setCareerExcerptUr] = useState('انسانیت کی خدمت اور شاندار طبی ماحول میں شمولیت اختیار کریں۔ پنجاب ہیلتھ کیئر کمیشن سے تصدیق شدہ کیٹگری-۱ ہسپتال میں کیریئر رہنمائی۔')
  const [careerHeroImage, setCareerHeroImage] = useState('')
  const [careerBlockOrder, setCareerBlockOrder] = useState<CareerPageBlockId[]>(DEFAULT_CAREER_BLOCK_ORDER)
  const [careerHeaderImages, setCareerHeaderImages] = useState<StudioGalleryImage[]>([])
  const [careerHeaderImagePosition, setCareerHeaderImagePosition] = useState<StudioImagePosition>('bottom')
  const [careerHeaderImageSize, setCareerHeaderImageSize] = useState<StudioImageSize>('balanced')
  const [careerHeaderLogoMode, setCareerHeaderLogoMode] = useState<CareerHeaderLogoMode>('default')
  const [careerHeaderLogoUrl, setCareerHeaderLogoUrl] = useState<string>('')
  const [careerHeaderLogoPosition, setCareerHeaderLogoPosition] = useState<CareerHeaderLogoPosition>('top-center')
  const [careerHeaderLogoSize, setCareerHeaderLogoSize] = useState<CareerHeaderLogoSize>('md')
  const [careerGalleryHeadingEn, setCareerGalleryHeadingEn] = useState('Current Hiring Announcements')
  const [careerGalleryHeadingUr, setCareerGalleryHeadingUr] = useState('ملازمت کے حالیہ اشتہارات و مواقع')
  const [careerGalleryImages, setCareerGalleryImages] = useState<StudioGalleryImage[]>([])
  const [careerGalleryImagePosition, setCareerGalleryImagePosition] = useState<StudioImagePosition>('below-title')
  const [careerGalleryImageSize, setCareerGalleryImageSize] = useState<StudioImageSize>('balanced')
  const [careerCvImages, setCareerCvImages] = useState<StudioGalleryImage[]>([])
  const [careerCvImagePosition, setCareerCvImagePosition] = useState<StudioImagePosition>('bottom')
  const [careerCvImageSize, setCareerCvImageSize] = useState<StudioImageSize>('balanced')
  const [careerHrImages, setCareerHrImages] = useState<StudioGalleryImage[]>([])
  const [careerHrImagePosition, setCareerHrImagePosition] = useState<StudioImagePosition>('bottom')
  const [careerHrImageSize, setCareerHrImageSize] = useState<StudioImageSize>('balanced')

  const [newsBlockOrder, setNewsBlockOrder] = useState<NewsPageBlockId[]>(DEFAULT_NEWS_BLOCK_ORDER)
  const [newsHeaderImages, setNewsHeaderImages] = useState<StudioGalleryImage[]>([])
  const [newsHeaderImagePosition, setNewsHeaderImagePosition] = useState<StudioImagePosition>('bottom')
  const [newsHeaderImageSize, setNewsHeaderImageSize] = useState<StudioImageSize>('balanced')
  const [newsTitleEn, setNewsTitleEn] = useState('Latest News & Medical Initiatives')
  const [newsTitleUr, setNewsTitleUr] = useState('ہسپتال کی سرگرمیاں اور مفت طبی کیمپس')
  const [newsExcerptEn, setNewsExcerptEn] = useState('Stay informed on upcoming community welfare medical camps, clinical technology advancements, and seasonal health alerts from Raazi Hospital.')
  const [newsExcerptUr, setNewsExcerptUr] = useState('الخدمت رازی ہسپتال راولپنڈی کے زیر اہتمام ہونے والے فلاحی طبی کیمپس، نئی تشخیصی مشینری کی تنصیب اور عوامی صحت کی اہم ہدایات۔')
  const [newsBadgeEn, setNewsBadgeEn] = useState('Hospital Newsroom & Camps')
  const [newsBadgeUr, setNewsBadgeUr] = useState('کمیونٹی سروسز')

  const [careerSections, setCareerSections] = useState<DynamicCmsSection[]>(DEFAULT_CAREER_SECTIONS)
  const [newsSections, setNewsSections] = useState<DynamicCmsSection[]>(DEFAULT_NEWS_SECTIONS)
  const [newsArticles, setNewsArticles] = useState<StudioNewsArticle[]>(DEFAULT_STUDIO_NEWS_ARTICLES)
  const [newsBulletinsHeadingEn, setNewsBulletinsHeadingEn] = useState('Published Bulletins & Press Releases')
  const [newsBulletinsHeadingUr, setNewsBulletinsHeadingUr] = useState('شائع شدہ خبریں و بیانات')

  const [careerCvHeadingEn, setCareerCvHeadingEn] = useState('Submit Your CV for Upcoming Opportunities')
  const [careerCvHeadingUr, setCareerCvHeadingUr] = useState('مستقبل کے مواقع کے لیے سی وی ارسال کریں')
  const [careerCvBodyEn, setCareerCvBodyEn] = useState('Al-Khidmat Raazi Hospital continuously accepts qualified applications for medical consultants, nursing officers, and clinical support staff for upcoming departmental rosters.')
  const [careerCvBodyUr, setCareerCvBodyUr] = useState('الخدمت رازی ہسپتال میں ڈاکٹرز، نرسنگ اور پیرامیڈیکل اسٹاف کی بھرتی وقتاً فوقتاً کی جاتی ہے۔ اپنا اپڈیٹ شدہ سی وی محکمہ ہیومن ریسورسز کو ارسال کریں۔')
  const [careerHrHeadingEn, setCareerHrHeadingEn] = useState('Connect with Human Resources')
  const [careerHrHeadingUr, setCareerHrHeadingUr] = useState('محکمہ ہیومن ریسورسز سے رابطہ')

  const [publicPagesActiveSubTab, setPublicPagesActiveSubTab] = useState<
    'careers' | 'news' | 'timings' | 'locations' | 'portal' | 'appointments' | 'about' | 'impact' | 'licenses' | 'patientGuide' | 'legal' | 'contact' | 'donate' | 'gallery' | 'eservices'
  >('careers')

  // Public Pages Extended Fields
  const [careerContactPhone, setCareerContactPhone] = useState('051 4906611')
  const [careerContactEmail, setCareerContactEmail] = useState('jobs@alkhidmat.com')
  const [portalHmisUrl, setPortalHmisUrl] = useState('http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx')
  const [portalLoginNoticeEn, setPortalLoginNoticeEn] = useState('Access digital electronic medical records, diagnostic pathology results, and radiologic reports.')
  const [portalLoginNoticeUr, setPortalLoginNoticeUr] = useState('آن لائن تشخیصی ٹیسٹ رپورٹس، ریڈیالوجی اور الیکٹرانک میڈیکل ریکارڈز تک براہ راست رسائی۔')
  const [appointmentHelpline, setAppointmentHelpline] = useState('051-111-122-333')
  const [appointmentWhatsApp, setAppointmentWhatsApp] = useState('+923005551943')
  const [appointmentPolicyEn, setAppointmentPolicyEn] = useState('OPD appointments are confirmed with prioritized queue tokens. Please arrive 15 minutes before your scheduled slot.')
  const [appointmentPolicyUr, setAppointmentPolicyUr] = useState('او پی ڈی اپوائنٹمنٹ کی تصدیق ترجیحی کیو ٹوکن کے ساتھ کی جاتی ہے۔ برائے مہربانی اپنے مقررہ وقت سے ۱۵ منٹ قبل تشریف لائیں۔')
  const [appointmentHeroBreadcrumbEn, setAppointmentHeroBreadcrumbEn] = useState('Outpatient Appointments')
  const [appointmentHeroBreadcrumbUr, setAppointmentHeroBreadcrumbUr] = useState('او پی ڈی اپوائنٹمنٹس')
  const [appointmentHeroTitleEn, setAppointmentHeroTitleEn] = useState('Outpatient Appointment Coordination')
  const [appointmentHeroTitleUr, setAppointmentHeroTitleUr] = useState('آن لائن اپوائنٹمنٹ سروس')
  const [appointmentHeroSubtitleEn, setAppointmentHeroSubtitleEn] = useState('Coordinate an outpatient consultation with verified PMDC specialists. Book directly online as a guest or contact our 24/7 reception desk.')
  const [appointmentHeroSubtitleUr, setAppointmentHeroSubtitleUr] = useState('الخدمت رازی ہسپتال راولپنڈی میں ماہر معالجین سے معائنہ کے لیے آن لائن وقت حاصل کریں۔ محفوظ، شفاف اور آسان طریقہ کار۔')
  const [appointmentHeroHoursEn, setAppointmentHeroHoursEn] = useState('Mon – Sat · 8:00 AM – 10:00 PM (+ Sunday)')
  const [appointmentHeroHoursUr, setAppointmentHeroHoursUr] = useState('پیر تا ہفتہ · صبح ۸ تا رات ۱۰ (مع اتوار کلینک)')
  const [appointmentArrivalNoteEn, setAppointmentArrivalNoteEn] = useState('')
  const [appointmentArrivalNoteUr, setAppointmentArrivalNoteUr] = useState('')
  const [appointmentGuidelinesTitleEn, setAppointmentGuidelinesTitleEn] = useState('Essential Patient Guidelines')
  const [appointmentGuidelinesTitleUr, setAppointmentGuidelinesTitleUr] = useState('ضروری ہدایات برائے مریض')
  const [appointmentGuidelinesBodyEn, setAppointmentGuidelinesBodyEn] = useState('OPD registration counters close at 5:30 PM. Please bring all past medical files, diagnostic imaging, and an official identity document (CNIC / B-Form).')
  const [appointmentGuidelinesBodyUr, setAppointmentGuidelinesBodyUr] = useState('او پی ڈی رجسٹریشن شام ۵:۳۰ بجے بند ہو جاتی ہے۔ معائنے کے وقت پچھلے نسخہ جات، رپورٹس اور شناختی کارڈ ساتھ لانا ضروری ہے۔')
  const [appointmentSteps, setAppointmentSteps] = useState<ApptStepItem[]>(DEFAULT_APPT_STEPS)
  const [appointmentSpecialties, setAppointmentSpecialties] = useState<ApptSpecialtyItem[]>(DEFAULT_APPT_SPECIALTIES)
  const [appointmentTimings, setAppointmentTimings] = useState<ApptTimingRow[]>(DEFAULT_APPT_TIMINGS)
  const [locationsWayfindingEn, setLocationsWayfindingEn] = useState('Block R-5: 24/7 Emergency & Critical Care. Block R-6: Multidisciplinary OPD & Diagnostics. Block R-10: Inpatient Wards & Surgery.')
  const [locationsWayfindingUr, setLocationsWayfindingUr] = useState('بلاک آر-۵: ایمرجنسی ۲۴/۷ و انتہائی نگہداشت۔ بلاک آر-۶: کنسلٹنٹ او پی ڈی اور لیب۔ بلاک آر-۱۰: ان پیشنٹ وارڈز اور آپریشن تھیٹرز۔')

  const [patientGuideVisitingEn, setPatientGuideVisitingEn] = useState('General Visiting Hours: 04:00 PM - 07:00 PM. Maximum 2 attendants per patient in private rooms, 1 attendant in general wards.')
  const [patientGuideAdmissionEn, setPatientGuideAdmissionEn] = useState('Admission requires CNIC, consultant admission order, and emergency triage stamp.')
  const [patientGuideVisitingUr, setPatientGuideVisitingUr] = useState('ملاقات کے اوقات: شام ۴:۰۰ تا ۷:۰۰ بجے۔ پرائیویٹ روم میں زیادہ سے زیادہ ۲ اور جنرل وارڈ میں ۱ تیماردار کی اجازت ہے۔')
  const [patientGuideAdmissionUr, setPatientGuideAdmissionUr] = useState('داخلے کے لیے شناختی کارڈ، کنسلٹنٹ کا ایڈمشن آرڈر اور ایمرجنسی ٹرائی ایج مہر لازمی ہے۔')
  const [patientGuideDischargeEn, setPatientGuideDischargeEn] = useState('Discharge clearances are processed daily between 11:00 AM and 02:00 PM upon consultant approval.')
  const [patientGuideDischargeUr, setPatientGuideDischargeUr] = useState('مریض کے ڈسچارج کے تمام معاملات کنسلٹنٹ کی منظوری کے بعد روزانہ صبح ۱۱ سے دوپہر ۲ بجے تک مکمل کیے جاتے ہیں۔')

  const [careerNoticeEn, setCareerNoticeEn] = useState('Medical Officers, Staff Nurses, and Technical Residencies. Send CV to jobs@alkhidmat.com.')
  const [careerNoticeUr, setCareerNoticeUr] = useState('میڈیکل آفیسرز، اسٹاف نرسز اور ٹیکنیکل ریذیڈنسیز۔ اپنا سی وی jobs@alkhidmat.com پر ارسال کریں۔')

  const [impactSummaryEn, setImpactSummaryEn] = useState('Over 20 years, Raazi Hospital has delivered 500,000+ subsidized medical treatments through Alkhidmat Foundation.')
  const [impactSummaryUr, setImpactSummaryUr] = useState('گزشتہ ۲۰ سالوں میں رازی ہسپتال نے الخدمت فاؤنڈیشن کے تعاون سے ۵ لاکھ سے زائد مستحق افراد کو مفت اور رعایتی علاج فراہم کیا۔')
  const [impactZakatBeneficiariesEn, setImpactZakatBeneficiariesEn] = useState('Over 65,000 deserving patients supported annually through 100% Shariah-audited Zakat fund.')
  const [impactZakatBeneficiariesUr, setImpactZakatBeneficiariesUr] = useState('سالانہ ۶۵ ہزار سے زائد نادار مریضوں کا ۱۰۰ فیصد شرعی مصدقہ زکوٰۃ فنڈ کے ذریعے مفت علاج۔')
  const [impactAnnualPatientsCount, setImpactAnnualPatientsCount] = useState('520,000+')

  const [patientRightsCharterEn, setPatientRightsCharterEn] = useState('Every patient has the right to respectful, confidential, and quality healthcare regardless of financial status.')
  const [disclaimerNoticeEn, setDisclaimerNoticeEn] = useState('Medical information provided on this platform is for guidance and does not replace in-person diagnosis by a physician.')
  const [privacyPolicyNoticeEn, setPrivacyPolicyNoticeEn] = useState('Patient clinical records and identity are strictly confidential under PHC patient data protection guidelines.')
  const [termsOfServiceNoticeEn, setTermsOfServiceNoticeEn] = useState('By utilizing this digital platform, patients agree to standard appointment guidelines and hospital rules.')

  // ═══════════════════════════════════════════════════════════════════════════
  // 9. OTHER PUBLIC PAGES STATE
  // ═══════════════════════════════════════════════════════════════════════════
  const [aboutIntroEn, setAboutIntroEn] = useState('Al-Khidmat Raazi Hospital began its journey in 2006 with nothing more than a small OPD and a big dream to serve humanity. By the grace of Allah and the selfless support of generous donors, that humble beginning has today transformed into a 250-Bed healthcare institution, trusted and respected by all communities far and wide. At Raazi Hospital, healthcare is not a business — it is a service. Every medical facility is offered on a strictly cost-only, non-profit basis, ensuring that quality treatment remains within reach for all. The true soul of Raazi Hospital lies in its compassion: those who cannot afford treatment are never turned away. Instead, they are cared for Fi Sabeelillah, with dignity, mercy, and hope.')
  const [aboutIntroUr, setAboutIntroUr] = useState('الخدمت رازی ہسپتال نے ۲۰۰۶ میں ایک چھوٹے او پی ڈی اور انسانیت کی خدمت کے بڑے عزم کے ساتھ اپنے سفر کا آغاز کیا۔ اللہ تعالیٰ کے فضل و کرم اور مخیر حضرات کے بے لوث تعاون سے، یہ عاجزانہ شروعات آج ۲۵۰ بستروں کے ایک ایسے جدید ہسپتال میں تبدیل ہو چکی ہے جس پر دور و نزدیک کی تمام برادریاں بھرپور اعتماد کرتی ہیں۔ رازی ہسپتال میں علاج کوئی کاروبار نہیں بلکہ ایک خدمت ہے۔ ہر طبی سہولت بلا منافع، محض لاگت کی بنیاد پر فراہم کی جاتی ہے تاکہ معیاری علاج ہر خاص و عام کی پہنچ میں رہے۔ رازی ہسپتال کی اصل روح اس کے جذبۂ ہمدردی میں پنہاں ہے: علاج کے اخراجات برداشت نہ کر سکنے والوں کو کبھی مایوس نہیں لوٹایا جاتا، بلکہ انہیں فی سبیل اللہ عزت، شفقت اور امید کے ساتھ مکمل طبی نگہداشت فراہم کی جاتی ہے۔')
  const [aboutMissionEn, setAboutMissionEn] = useState('To provide comprehensive, compassionate, and high-standard medical treatment to all segments of society without discrimination.')
  const [aboutMissionUr, setAboutMissionUr] = useState('بغیر کسی تفریق کے معاشرے کے تمام طبقات کو اعلیٰ ترین، معیاری اور ہمدردانہ طبی علاج فراہم کرنا۔')
  const [aboutVisionEn, setAboutVisionEn] = useState('To become the most trusted not-for-profit teaching and tertiary healthcare network in Pakistan.')
  const [aboutVisionUr, setAboutVisionUr] = useState('پاکستان کا سب سے زیادہ قابلِ اعتماد فلاحی و تدریسی ہسپتال بننا۔')
  const [aboutHistoryEn, setAboutHistoryEn] = useState('Starting as an outpatient dispensary in 2004, Raazi Hospital has expanded into a 250-bed multidisciplinary complex serving 500,000+ patients annually.')
  const [aboutHistoryUr, setAboutHistoryUr] = useState('۲۰۰۴ میں ایک کلینک سے آغاز کرتے ہوئے، رازی ہسپتال آج ۲۵۰ بستروں کے جدید ملٹی اسپیشلٹی ہسپتال کی شکل اختیار کر چکا ہے۔')

  const [managementBoardEn, setManagementBoardEn] = useState('Governed by an independent Board of Trustees and Executive Clinical Committee comprising senior healthcare administrators.')
  const [licensesPhcEn, setLicensesPhcEn] = useState('Punjab Healthcare Commission (PHC) Category-1 Regular License #39521.')
  const [licensesPnacEn, setLicensesPnacEn] = useState('PNAC Accredited Clinical Pathology and Molecular Diagnostic Laboratories (ISO 15189 Standard).')
  const [licensesPnacUr, setLicensesPnacUr] = useState('پاکستان نیشنل ایکریڈیٹیشن کونسل (PNAC) اور آئی ایس او ۱۵۱۸۹ سے تصدیق شدہ پیتھالوجی لیبارٹریز۔')
  const [licensesPmdcEn, setLicensesPmdcEn] = useState('100% Specialist Consultants and Surgeons verified by Pakistan Medical & Dental Council (PM&DC).')
  const [licensesPmdcUr, setLicensesPmdcUr] = useState('تمام ماہر ڈاکٹرز اور سرجنز پاکستان میڈیکل اینڈ ڈینٹل کونسل (PM&DC) سے تصدیق شدہ۔')

  const [contactWhatsApp, setContactWhatsApp] = useState('+923005551943')

  const [legalPrivacyPolicyEn, setLegalPrivacyPolicyEn] = useState('Patient records and clinical communications are strictly protected under Punjab Healthcare Commission privacy frameworks.')
  const [legalPrivacyPolicyUr, setLegalPrivacyPolicyUr] = useState('مریضوں کا طبی ریکارڈ اور ذاتی معلومات پنجاب ہیلتھ کیئر کمیشن کے رازداری کے قوانین کے تحت محفوظ رکھی جاتی ہیں۔')
  const [legalTermsEn, setLegalTermsEn] = useState('Appointment scheduling on this portal constitutes a confirmed consultation slot at Al-Khidmat Raazi Hospital Rawalpindi.')
  const [legalTermsUr, setLegalTermsUr] = useState('اس پورٹل پر بک کی گئی اپوائنٹمنٹ الخدمت رازی ہسپتال راولپنڈی میں او پی ڈی چیک اپ کی تصدیق شدہ درخواست ہے۔')
  const [legalPatientRightsEn, setLegalPatientRightsEn] = useState('Right to informed consent, dignified care, transparent billing, and second medical opinion.')
  const [legalPatientRightsUr, setLegalPatientRightsUr] = useState('عزت و احترام، باخبر رضامندی، شفاف اخراجات اور دوسری طبی رائے حاصل کرنے کا بنیادی حق۔')

  const [eservicesPortalEn, setEservicesPortalEn] = useState('Access HMIS online laboratory test reports, patient portal registrations, and home health services.')
  const [eservicesPortalUr, setEservicesPortalUr] = useState('آن لائن لیب ٹیسٹ رپورٹس، مریض پورٹل رجسٹریشن اور ہوم سیمپل کلیکشن کی سہولیات۔')
  const [eservicesHomeCollectionPhone, setEservicesHomeCollectionPhone] = useState('0300-5551943')

  // Dynamic Section Action Helpers
  // ─── About Page Dynamic Section Handlers ─────────────────────────────────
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
      imageUrl: '/media/gallery/raazi-operation-theatre-surgical-suite.webp',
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
        contentEn: 'Named after the greatest clinician of the Islamic Golden Age, Al-Khidmat Raazi Hospital honors the timeless principles of scientific observation, empirical diagnosis, and compassionate charity. Abu Bakr al-Razi insisted that healing must never be denied to those without wealth.',
        contentUr: 'اسلامی تاریخ کے عظیم ترین طبیب کے نام سے منسوب، رازی ہسپتال سائنسی تحقیق، درست تشخیص اور بلا تفریق ہمدردی کے اصولوں پر قائم ہے۔ الرازی کا واضح فرمان تھا کہ علاج کسی دولت مند کا حق نہیں بلکہ ہر انسان کی بنیادی ضرورت ہے۔',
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
        imageUrl: '/media/gallery/raazi-inpatient-executive-ward.webp',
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
        contentUr: 'جڑواں شہروں کی بڑھتی ہوئی آبادی کے پیش نظر رازی ہسپتال میں جدید لیمینار ایئر فلو آپریشن تھیٹرز، جدید این آئی سی یو اور چوبیس گھنٹے کمپیوٹرائزڈ لیب کی سہولت شامل کی گئی ہے۔',
        ctaTextEn: 'Explore Campus Facilities',
        ctaUrl: '/locations',
        imagePosition: 'top',
        imageUrl: '/media/gallery/raazi-operation-theatre-surgical-suite.webp',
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
    const target = updated[targetIdx]
    if (temp && target) {
      updated[index] = target
      updated[targetIdx] = temp
      updated.forEach((s, idx) => { s.order = idx + 1 })
      setAboutSections(updated)
      saveToLocalStorage()
    }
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

  const handleAddCareerSection = () => {
    const newSec: DynamicCmsSection = {
      id: `sec_career_${Date.now()}`,
      titleEn: 'New Career Opportunity / Department Initiative',
      titleUr: 'نئی اسامی / ہسپتال سرگرمی',
      subtitleEn: 'Clinical & Administrative Division',
      subtitleUr: 'طبی و انتظامی شعبہ',
      badgeEn: 'New Update',
      badgeUr: 'تازہ ترین',
      contentEn: 'Provide details about this medical opening, resident training, or department facility...',
      contentUr: 'اس اسامی یا تربیتی پروگرام کی تفصیلات درج کریں...',
      imagePosition: 'none',
      order: careerSections.length + 1,
      isEnabled: true,
    }
    const updated = [...careerSections, newSec]
    setCareerSections(updated)
    saveToLocalStorage()
  }

  const handleMoveCareerSection = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1
    if (targetIdx < 0 || targetIdx >= careerSections.length) return
    const updated = [...careerSections]
    const current = updated[index]
    const target = updated[targetIdx]
    if (!current || !target) return
    updated[index] = target
    updated[targetIdx] = current
    updated.forEach((s, idx) => { s.order = idx + 1 })
    setCareerSections(updated)
    saveToLocalStorage()
  }

  const handleDuplicateCareerSection = (sec: DynamicCmsSection) => {
    const duplicate: DynamicCmsSection = {
      ...sec,
      id: `sec_career_${Date.now()}`,
      titleEn: `${sec.titleEn} (Copy)`,
      titleUr: sec.titleUr ? `${sec.titleUr} (کاپی)` : '',
      order: careerSections.length + 1,
    }
    const updated = [...careerSections, duplicate]
    setCareerSections(updated)
    saveToLocalStorage()
    setToastType('success')
    setToastMessage(`✅ Duplicated section: ${duplicate.titleEn}`)
  }

  const handleMoveCareerSectionToTop = (index: number) => {
    if (index === 0) return
    const updated = [...careerSections]
    const [item] = updated.splice(index, 1)
    if (item) updated.unshift(item)
    updated.forEach((s, idx) => { s.order = idx + 1 })
    setCareerSections(updated)
    saveToLocalStorage()
  }

  const handleMoveCareerSectionToBottom = (index: number) => {
    if (index === careerSections.length - 1) return
    const updated = [...careerSections]
    const [item] = updated.splice(index, 1)
    if (item) updated.push(item)
    updated.forEach((s, idx) => { s.order = idx + 1 })
    setCareerSections(updated)
    saveToLocalStorage()
  }

  const handleAddCareerSectionPreset = (presetKey: string) => {
    let preset: Partial<DynamicCmsSection> = {}
    if (presetKey === 'mo') {
      preset = {
        titleEn: 'Medical Officer (MO) — Emergency & ICU',
        titleUr: 'میڈیکل آفیسر (ایم او) — ایمرجنسی و آئی سی یو',
        subtitleEn: 'Clinical Services Division · 24/7 Rotational',
        subtitleUr: 'شعبہ ایمرجنسی و انتہائی نگہداشت',
        badgeEn: 'Walk-In Interview',
        badgeUr: 'فوری ضرورت',
        contentEn: 'Al-Khidmat Raazi Hospital is seeking dedicated, PM&DC-registered Medical Officers with experience in emergency triage, patient resuscitation, and critical care management. Competitive compensation, CME allowances, and ethical clinical environment.',
        contentUr: 'الخدمت رازی ہسپتال راولپنڈی کو ایمرجنسی ٹرائی ایج، آئی سی یو اور وارڈز کے لیے تجربہ کار اور پی ایم اینڈ ڈی سی سے تصدیق شدہ میڈیکل آفیسرز کی فوری ضرورت ہے۔ پرکشش تنخواہ اور شاندار طبی ماحول۔',
        ctaTextEn: 'Send CV to jobs@alkhidmat.com',
        ctaUrl: 'mailto:jobs@alkhidmat.com?subject=Application%20for%20Medical%20Officer%20Role',
        imagePosition: 'top',
        imageUrl: '/media/gallery/raazi-consultant-opd-wing.webp',
        bgStyle: 'subtle-blue',
      }
    } else if (presetKey === 'nurse') {
      preset = {
        titleEn: 'Staff Nurses & Neonatal Care Specialists (NICU)',
        titleUr: 'اسٹاف نرسز و نوزائیدہ انتہائی نگہداشت (این آئی سی یو)',
        subtitleEn: 'Inpatient & Maternal Care Unit',
        subtitleUr: 'شعبہ نرسنگ و این آئی سی یو',
        badgeEn: 'Full-Time Opening',
        badgeUr: 'ملازمت کا موقع',
        contentEn: 'PNC-certified female Staff Nurses required for Neonatal Intensive Care (NICU), Post-Operative Ward, and Labor Room. Minimum 1-2 years clinical experience in a tertiary hospital. Shift-based schedule with dedicated security and transportation support.',
        contentUr: 'این آئی سی یو، آپریشن تھیٹر ریکوری اور گائنی وارڈز کے لیے پاکستان نرسنگ کونسل سے تصدیق شدہ اسٹاف نرسز کی ضرورت۔ معیاری سہولیات اور مکمل سیکیورٹی و احترام۔',
        ctaTextEn: 'Call HR 051 4906611',
        ctaUrl: 'tel:0514906611',
        imagePosition: 'top',
        imageUrl: '/media/gallery/raazi-neonatal-incubator-suite.webp',
        bgStyle: 'default',
      }
    } else if (presetKey === 'cme') {
      preset = {
        titleEn: 'Continuing Medical Education (CME) & House Officer Training',
        titleUr: 'طبی تربیت و سی ایم ای سیمینارز پروگرام',
        subtitleEn: 'Academic & Clinical Excellence Initiative',
        subtitleUr: 'اکیڈمک ریسرچ و کلینکل ٹریننگ',
        badgeEn: 'Academic Residency',
        badgeUr: 'تربیتی پروگرام',
        contentEn: 'Regular clinical audits, mortality meetings, emergency airway workshops, and infection control seminars conducted under senior PM&DC fellows. Equipping young physicians with evidence-based, compassionate healing skills.',
        contentUr: 'سینئر پروفیسرز اور کنسلٹنٹس کی زیر نگرانی جدید ایئر وے ورکشاپس، انفیکشن کنٹرول اور کلینکل سیمینارز۔ نوجوان ڈاکٹروں کے لیے پیشہ ورانہ مہارت حاصل کرنے کا شاندار موقع۔',
        ctaTextEn: 'Inquire via WhatsApp',
        ctaUrl: 'https://wa.me/923005551943',
        imagePosition: 'top',
        imageUrl: '/media/gallery/raazi-operation-theatre-surgical-suite.webp',
        bgStyle: 'bordered',
      }
    }

    const newSec: DynamicCmsSection = {
      id: `sec_career_${Date.now()}`,
      titleEn: preset.titleEn || 'New Clinical Opening',
      titleUr: preset.titleUr || 'نئی اسامی',
      subtitleEn: preset.subtitleEn || 'Department Initiative',
      subtitleUr: preset.subtitleUr || '',
      badgeEn: preset.badgeEn || 'Active',
      badgeUr: preset.badgeUr || 'جاری',
      contentEn: preset.contentEn || 'Role details and qualifications...',
      contentUr: preset.contentUr || '',
      ctaTextEn: preset.ctaTextEn || '',
      ctaUrl: preset.ctaUrl || '',
      imagePosition: (preset.imagePosition as any) || 'none',
      imageUrl: preset.imageUrl || '',
      bgStyle: (preset.bgStyle as any) || 'default',
      order: careerSections.length + 1,
      isEnabled: true,
    }
    const updated = [...careerSections, newSec]
    setCareerSections(updated)
    saveToLocalStorage()
    setToastType('success')
    setToastMessage(`✅ Added career preset: ${newSec.titleEn}`)
  }

  const handleDeleteCareerSection = (id: string) => {
    if (confirm('Are you sure you want to delete this section from the Careers page?')) {
      const updated = careerSections.filter((s) => s.id !== id)
      updated.forEach((s, idx) => { s.order = idx + 1 })
      setCareerSections(updated)
      saveToLocalStorage()
    }
  }

  const handleDuplicateNewsSection = (sec: DynamicCmsSection) => {
    const duplicate: DynamicCmsSection = {
      ...sec,
      id: `sec_news_${Date.now()}`,
      titleEn: `${sec.titleEn} (Copy)`,
      titleUr: sec.titleUr ? `${sec.titleUr} (کاپی)` : '',
      order: newsSections.length + 1,
    }
    const updated = [...newsSections, duplicate]
    setNewsSections(updated)
    saveToLocalStorage()
    setToastType('success')
    setToastMessage(`✅ Duplicated news announcement: ${duplicate.titleEn}`)
  }

  const handleMoveNewsSectionToTop = (index: number) => {
    if (index === 0) return
    const updated = [...newsSections]
    const [item] = updated.splice(index, 1)
    if (item) updated.unshift(item)
    updated.forEach((s, idx) => { s.order = idx + 1 })
    setNewsSections(updated)
    saveToLocalStorage()
  }

  const handleMoveNewsSectionToBottom = (index: number) => {
    if (index === newsSections.length - 1) return
    const updated = [...newsSections]
    const [item] = updated.splice(index, 1)
    if (item) updated.push(item)
    updated.forEach((s, idx) => { s.order = idx + 1 })
    setNewsSections(updated)
    saveToLocalStorage()
  }

  const handleAddNewsSectionPreset = (presetKey: string) => {
    let preset: Partial<DynamicCmsSection> = {}
    if (presetKey === 'camp') {
      preset = {
        titleEn: 'Free Community Ophthalmology & Diabetes Medical Camp',
        titleUr: 'مفت آنکھوں کا معائنہ اور شوگر کنٹرول طبی کیمپ',
        subtitleEn: 'Alkhidmat Community Outreach Initiative',
        subtitleUr: 'الخدمت فلاحی طبی خدمات',
        badgeEn: 'Free Public Camp',
        badgeUr: 'مفت طبی کیمپ',
        contentEn: 'Al-Khidmat Raazi Hospital Rawalpindi announces a free medical camp featuring complimentary blood glucose screening, cataract evaluation, specialist OPD consultations, and subsidized medicines for deserving families. Date: Sunday 9:00 AM to 3:00 PM at Main Hospital Complex.',
        contentUr: 'الخدمت رازی ہسپتال راولپنڈی کے زیر اہتمام اتوار کو مفت میڈیکل کیمپ کا انعقاد۔ ماہر امراض چشم اور شوگر سپیشلسٹ کے مفت معائنے، فری بی ایس آر ٹیسٹ اور مفت ادویات کی فراہمی۔',
        ctaTextEn: 'Inquire via 051 111 122 333',
        ctaUrl: 'tel:051111122333',
        imagePosition: 'top',
        imageUrl: '/media/gallery/raazi-consultant-opd-wing.webp',
        bgStyle: 'subtle-blue',
      }
    } else if (presetKey === 'tech') {
      preset = {
        titleEn: 'Inauguration of Advanced High-Definition Laparoscopic Surgical Tower',
        titleUr: 'جدید ایچ ڈی لیپروسکوپک سرجیکل ٹاور کا افتتاح',
        subtitleEn: 'Department of Minimally Invasive Surgery',
        subtitleUr: 'شعبہ جدید کم سے کم تکلیف دہ سرجری',
        badgeEn: 'Clinical Upgrade',
        badgeUr: 'جدید ترین سہولت',
        contentEn: 'Raazi Hospital has installed cutting-edge 4K laparoscopic imaging systems for minimally invasive gallbladder, hernia, and appendix surgeries. Patients benefit from smaller incisions, minimal post-op pain, and rapid 24-hour discharge.',
        contentUr: 'رازی ہسپتال میں جدید ترین ۴ کے لیپروسکوپک کیمرہ سسٹم نصب کر دیا گیا ہے۔ پتے، ہرنیا اور اپینڈکس کے بغیر چیرے کے آپریشن اب کم سے کم وقت اور فوری صحتیابی کے ساتھ دستیاب ہیں۔',
        ctaTextEn: 'View Surgical Department',
        ctaUrl: '/services',
        imagePosition: 'top',
        imageUrl: '/media/gallery/raazi-operation-theatre-surgical-suite.webp',
        bgStyle: 'default',
      }
    } else if (presetKey === 'advisory') {
      preset = {
        titleEn: 'Seasonal Dengue Prevention & 24/7 Diagnostic Platelet Support',
        titleUr: 'ڈینگی بخار سے بچاؤ کی ہدایات اور ۲۴ گھنٹے سی بی سی و پلیٹلیٹس ٹیسٹ',
        subtitleEn: 'Public Health Alert · 24/7 Pathology Laboratory',
        subtitleUr: 'عوامی آگاہی و ۲۴ گھنٹے لیب سہولت',
        badgeEn: 'Health Advisory',
        badgeUr: 'صحت عامہ کی ہدایت',
        contentEn: 'Important health alert for Rawalpindi & Islamabad residents regarding monsoon mosquito prevention. Raazi Hospital 24/7 Pathology Lab offers rapid CBC and NS1 Dengue Antigen tests with online HMIS report delivery within 2 hours.',
        contentUr: 'بارشوں کے موسم میں ڈینگی کے پھیلاؤ کے پیش نظر احتیاطی تدابیر اختیار کریں۔ رازی ہسپتال کی تشخیصی لیبارٹری میں سی بی سی، پلیٹلیٹس اور ڈینگی ٹیسٹ کی سہولت ۲۴ گھنٹے دستیاب ہے۔',
        ctaTextEn: 'Online Lab Reports (HMIS)',
        ctaUrl: 'http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx',
        imagePosition: 'top',
        imageUrl: '/media/gallery/raazi-hospital-main-entry.webp',
        bgStyle: 'bordered',
      }
    }

    const newSec: DynamicCmsSection = {
      id: `sec_news_${Date.now()}`,
      titleEn: preset.titleEn || 'New Medical Camp / Announcement',
      titleUr: preset.titleUr || 'نیا اعلان',
      subtitleEn: preset.subtitleEn || '',
      subtitleUr: preset.subtitleUr || '',
      badgeEn: preset.badgeEn || 'News',
      badgeUr: preset.badgeUr || 'خبر',
      contentEn: preset.contentEn || 'Announcement details...',
      contentUr: preset.contentUr || '',
      ctaTextEn: preset.ctaTextEn || '',
      ctaUrl: preset.ctaUrl || '',
      imagePosition: (preset.imagePosition as any) || 'none',
      imageUrl: preset.imageUrl || '',
      bgStyle: (preset.bgStyle as any) || 'default',
      order: newsSections.length + 1,
      isEnabled: true,
    }
    const updated = [...newsSections, newSec]
    setNewsSections(updated)
    saveToLocalStorage()
    setToastType('success')
    setToastMessage(`✅ Added news announcement: ${newSec.titleEn}`)
  }

  const handleAddNewsSection = () => {
    const newSec: DynamicCmsSection = {
      id: `sec_news_${Date.now()}`,
      titleEn: 'New Medical Camp / Hospital Announcement',
      titleUr: 'نیا طبی کیمپ / ہسپتال کا اہم اعلان',
      subtitleEn: 'Community Health Advisory',
      subtitleUr: 'شعبہ عوامی آگاہی و صحت',
      badgeEn: 'Announcement',
      badgeUr: 'اہم خبر',
      contentEn: 'Provide full details, clinical dates, consulting physicians, and location of the announcement...',
      contentUr: 'اس خبر یا کیمپ کی مکمل تفصیلات، تاریخ اور معالجین کی معلومات درج کریں...',
      imagePosition: 'none',
      order: newsSections.length + 1,
      isEnabled: true,
    }
    const updated = [...newsSections, newSec]
    setNewsSections(updated)
    saveToLocalStorage()
  }

  const handleMoveNewsSection = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1
    if (targetIdx < 0 || targetIdx >= newsSections.length) return
    const updated = [...newsSections]
    const current = updated[index]
    const target = updated[targetIdx]
    if (!current || !target) return
    updated[index] = target
    updated[targetIdx] = current
    updated.forEach((s, idx) => { s.order = idx + 1 })
    setNewsSections(updated)
    saveToLocalStorage()
  }

  const handleDeleteNewsSection = (id: string) => {
    if (confirm('Are you sure you want to delete this news item / section?')) {
      const updated = newsSections.filter((s) => s.id !== id)
      updated.forEach((s, idx) => { s.order = idx + 1 })
      setNewsSections(updated)
      saveToLocalStorage()
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 11. HOSPITAL MANAGEMENT & BOARD STATE
  // ═══════════════════════════════════════════════════════════════════════════
  const [managementData, setManagementData] = useState<ManagementSectionsData>(MANAGEMENT_LEADERSHIP)
  const [managementSubTab, setManagementSubTab] = useState<'board' | 'committee' | 'superintendents'>('board')

  // Helper functions for updating management leaders
  const updateBoardLeader = (id: string, field: keyof ManagementLeader, value: any) => {
    setManagementData((prev) => ({
      ...prev,
      boardLeaders: prev.boardLeaders.map((leader) =>
        leader.id === id ? { ...leader, [field]: value } : leader
      ),
    }))
    setIsDirty(true)
    setDirtyCount((c) => c + 1)
  }

  const updateCommitteeMember = (index: number, field: keyof ManagementLeader, value: any) => {
    setManagementData((prev) => {
      const nextList = [...prev.managementCommittee]
      if (nextList[index]) {
        nextList[index] = { ...nextList[index], [field]: value }
      }
      return { ...prev, managementCommittee: nextList }
    })
    setIsDirty(true)
    setDirtyCount((c) => c + 1)
  }

  const addCommitteeMember = () => {
    const newId = `member-${Date.now()}`
    const newMember: ManagementLeader = {
      id: newId,
      name: 'New Committee Member',
      nameUr: 'نئے رکن انتظامی کمیٹی',
      titleEn: 'Member',
      titleUr: 'رکن',
      initials: 'M',
      photoUrl: '/media/management/management-silhouette.webp',
      tier: 'committee',
    }
    setManagementData((prev) => ({
      ...prev,
      managementCommittee: [...prev.managementCommittee, newMember],
    }))
    setIsDirty(true)
    setDirtyCount((c) => c + 1)
  }

  const removeCommitteeMember = (index: number) => {
    if (!confirm('Are you sure you want to remove this committee member?')) return
    setManagementData((prev) => ({
      ...prev,
      managementCommittee: prev.managementCommittee.filter((_, i) => i !== index),
    }))
    setIsDirty(true)
    setDirtyCount((c) => c + 1)
  }

  const moveCommitteeMember = (index: number, direction: 'up' | 'down') => {
    setManagementData((prev) => {
      const nextList = [...prev.managementCommittee]
      const targetIndex = direction === 'up' ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= nextList.length) return prev
      const temp = nextList[index]!
      nextList[index] = nextList[targetIndex]!
      nextList[targetIndex] = temp
      return { ...prev, managementCommittee: nextList }
    })
    setIsDirty(true)
    setDirtyCount((c) => c + 1)
  }

  const updateSuperintendent = (index: number, field: keyof ManagementLeader, value: any) => {
    setManagementData((prev) => {
      const nextList = [...(prev.superintendents || [])]
      if (nextList[index]) {
        nextList[index] = { ...nextList[index], [field]: value }
      }
      return { ...prev, superintendents: nextList }
    })
    setIsDirty(true)
    setDirtyCount((c) => c + 1)
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PERSISTENCE: LOAD & SAVE VIA LOCALSTORAGE & BACKEND API
  // ═══════════════════════════════════════════════════════════════════════════

  const [isLoadingLiveConfig, setIsLoadingLiveConfig] = useState(true)

  // Parity guarantor: Ensures Careers (/career) and Home Services (/e-services) are NEVER missing
  const ensureNavPrimaryItemsParity = (items: any[]) => {
    if (!Array.isArray(items)) return items
    const result = [...items]
    const hasCareer = result.some((it) => it.key === 'career' || it.href === '/career')
    if (!hasCareer) {
      result.splice(5, 0, {
        key: 'career',
        labelEn: 'Careers',
        labelUr: 'کیریئرز',
        href: '/career',
        badge: 'Active',
        enabled: true,
      })
    }
    const hasHomeServices = result.some((it) => it.key === 'homeservices' || it.href === '/e-services')
    if (!hasHomeServices) {
      result.splice(4, 0, {
        key: 'homeservices',
        labelEn: 'Home Services',
        labelUr: 'گھریلو سہولیات',
        href: '/e-services',
        badge: '',
        enabled: true,
      })
    }
    return result
  }

  // Complete, exhaustive live state applier from database
  const applyLiveConfig = (d: any) => {
    if (!d || typeof d !== 'object') return

    // Section 1: Banner
    if (d.bannerActive !== undefined) setBannerActive(Boolean(d.bannerActive))
    if (d.bannerType !== undefined) setBannerType(d.bannerType)
    if (d.bannerTextEn !== undefined) setBannerTextEn(d.bannerTextEn || '')
    if (d.bannerTextUr !== undefined) setBannerTextUr(d.bannerTextUr || '')
    if (d.bannerLink !== undefined) setBannerLink(d.bannerLink || '')

    // Section 2: Header / Nav
    if (d.topBarPhone !== undefined) setTopBarPhone(d.topBarPhone)
    if (d.topBarEmergencyBadgeEn !== undefined) setTopBarEmergencyBadgeEn(d.topBarEmergencyBadgeEn)
    if (d.topBarEmergencyBadgeUr !== undefined) setTopBarEmergencyBadgeUr(d.topBarEmergencyBadgeUr)
    if (d.topBarZakatBadgeEn !== undefined) setTopBarZakatBadgeEn(d.topBarZakatBadgeEn)
    if (d.topBarZakatBadgeUr !== undefined) setTopBarZakatBadgeUr(d.topBarZakatBadgeUr)
    if (Array.isArray(d.navPrimaryItems) && d.navPrimaryItems.length > 0) setNavPrimaryItems(ensureNavPrimaryItemsParity(d.navPrimaryItems))
    if (Array.isArray(d.specialtiesNavList) && d.specialtiesNavList.length > 0) setSpecialtiesNavList(d.specialtiesNavList)
    if (Array.isArray(d.clinicalServicesDropdown) && d.clinicalServicesDropdown.length > 0) setClinicalServicesDropdown(d.clinicalServicesDropdown)
    if (Array.isArray(d.homeServicesDropdown) && d.homeServicesDropdown.length > 0) setHomeServicesDropdown(d.homeServicesDropdown)
    if (Array.isArray(d.patientPortalNavItems) && d.patientPortalNavItems.length > 0) setPatientPortalNavItems(d.patientPortalNavItems)
    if (Array.isArray(d.hospitalOverviewNavItems) && d.hospitalOverviewNavItems.length > 0) setHospitalOverviewNavItems(d.hospitalOverviewNavItems)
    if (Array.isArray(d.mobileBottomNavItems) && d.mobileBottomNavItems.length > 0) setMobileBottomNavItems(d.mobileBottomNavItems)

    // Section 3: Hero Section
    if (d.heroEyebrowEn !== undefined) setHeroEyebrowEn(d.heroEyebrowEn)
    if (d.heroEyebrowUr !== undefined) setHeroEyebrowUr(d.heroEyebrowUr)
    if (d.missionHeadlineEn !== undefined) setMissionHeadlineEn(d.missionHeadlineEn)
    if (d.missionHeadlineUr !== undefined) setMissionHeadlineUr(d.missionHeadlineUr)
    if (d.visionStatementEn !== undefined) setVisionStatementEn(d.visionStatementEn)
    if (d.visionStatementUr !== undefined) setVisionStatementUr(d.visionStatementUr)
    if (d.primaryCtaLabelEn !== undefined) setPrimaryCtaLabelEn(d.primaryCtaLabelEn)
    if (d.primaryCtaLabelUr !== undefined) setPrimaryCtaLabelUr(d.primaryCtaLabelUr)
    if (d.primaryCtaUrl !== undefined) setPrimaryCtaUrl(d.primaryCtaUrl)
    if (d.secondaryCtaLabelEn !== undefined) setSecondaryCtaLabelEn(d.secondaryCtaLabelEn)
    if (d.secondaryCtaLabelUr !== undefined) setSecondaryCtaLabelUr(d.secondaryCtaLabelUr)
    if (d.secondaryCtaUrl !== undefined) setSecondaryCtaUrl(d.secondaryCtaUrl)

    // Section 4: Doctor Search
    if (d.searchPlaceholderEn !== undefined) setSearchPlaceholderEn(d.searchPlaceholderEn)
    if (d.searchPlaceholderUr !== undefined) setSearchPlaceholderUr(d.searchPlaceholderUr)
    if (Array.isArray(d.symptomTags) && d.symptomTags.length > 0) setSymptomTags(d.symptomTags)

    // Section 5: Media Carousel
    if (d.heroVideoEmbedId !== undefined) setHeroVideoEmbedId(d.heroVideoEmbedId)
    if (d.slideAutoAdvanceSeconds !== undefined) setSlideAutoAdvanceSeconds(Number(d.slideAutoAdvanceSeconds) || 5)
    if (Array.isArray(d.carouselSlides) && d.carouselSlides.length > 0) {
      setCarouselSlides(
        d.carouselSlides.map((s: any, idx: number) => {
          const def = DEFAULT_CAROUSEL_SLIDES[idx]
          return {
            ...s,
            image: s.image && typeof s.image === 'string' && s.image.trim() ? s.image : (def?.image || ''),
          }
        })
      )
    }

    // Section 6: Featured Doctors (Slugs)
    if (Array.isArray(d.featuredDoctorSlugs) && d.featuredDoctorSlugs.length > 0) setFeaturedDoctorSlugs(d.featuredDoctorSlugs)

    // Section 8: Metrics
    if (d.metric1Value !== undefined) setMetric1Value(d.metric1Value)
    if (d.metric1LabelEn !== undefined) setMetric1LabelEn(d.metric1LabelEn)
    if (d.metric1LabelUr !== undefined) setMetric1LabelUr(d.metric1LabelUr)
    if (d.metric1DescEn !== undefined) setMetric1DescEn(d.metric1DescEn)
    if (d.metric2Value !== undefined) setMetric2Value(d.metric2Value)
    if (d.metric2LabelEn !== undefined) setMetric2LabelEn(d.metric2LabelEn)
    if (d.metric2LabelUr !== undefined) setMetric2LabelUr(d.metric2LabelUr)
    if (d.metric2DescEn !== undefined) setMetric2DescEn(d.metric2DescEn)
    if (d.metric3Value !== undefined) setMetric3Value(d.metric3Value)
    if (d.metric3LabelEn !== undefined) setMetric3LabelEn(d.metric3LabelEn)
    if (d.metric3LabelUr !== undefined) setMetric3LabelUr(d.metric3LabelUr)
    if (d.metric3DescEn !== undefined) setMetric3DescEn(d.metric3DescEn)
    if (d.metric4Value !== undefined) setMetric4Value(d.metric4Value)
    if (d.metric4LabelEn !== undefined) setMetric4LabelEn(d.metric4LabelEn)
    if (d.metric4LabelUr !== undefined) setMetric4LabelUr(d.metric4LabelUr)
    if (d.metric4DescEn !== undefined) setMetric4DescEn(d.metric4DescEn)
    if (d.metric5Value !== undefined) setMetric5Value(d.metric5Value)
    if (d.metric5LabelEn !== undefined) setMetric5LabelEn(d.metric5LabelEn)
    if (d.metric5LabelUr !== undefined) setMetric5LabelUr(d.metric5LabelUr)
    if (d.metric6Value !== undefined) setMetric6Value(d.metric6Value)
    if (d.metric6LabelEn !== undefined) setMetric6LabelEn(d.metric6LabelEn)
    if (d.metric6LabelUr !== undefined) setMetric6LabelUr(d.metric6LabelUr)
    if (d.metric7Value !== undefined) setMetric7Value(d.metric7Value)
    if (d.metric7LabelEn !== undefined) setMetric7LabelEn(d.metric7LabelEn)
    if (d.metric7LabelUr !== undefined) setMetric7LabelUr(d.metric7LabelUr)
    if (d.metric8Value !== undefined) setMetric8Value(d.metric8Value)
    if (d.metric8LabelEn !== undefined) setMetric8LabelEn(d.metric8LabelEn)
    if (d.metric8LabelUr !== undefined) setMetric8LabelUr(d.metric8LabelUr)
    if (d.impactReportPdfUrl !== undefined) setImpactReportPdfUrl(d.impactReportPdfUrl)

    // Section 9: Home Services
    if (d.homeServicesHeadingEn !== undefined) setHomeServicesHeadingEn(d.homeServicesHeadingEn)
    if (d.homeServicesHeadingUr !== undefined) setHomeServicesHeadingUr(d.homeServicesHeadingUr)
    if (Array.isArray(d.doorstepCards) && d.doorstepCards.length > 0) setDoorstepCards(d.doorstepCards)

    // Section 10: Trust Pillars
    if (Array.isArray(d.trustPillars) && d.trustPillars.length > 0) setTrustPillars(d.trustPillars)

    // Section 11: Emergency Setup & Campus Wayfinding
    if (d.emergencyPhone !== undefined) setEmergencyPhone(d.emergencyPhone)
    if (d.emergencyLandline !== undefined) setEmergencyLandline(d.emergencyLandline)
    if (d.ambulanceHotline !== undefined) setAmbulanceHotline(d.ambulanceHotline)
    if (d.emergencyBannerActive !== undefined) setEmergencyBannerActive(Boolean(d.emergencyBannerActive))
    if (d.emergencyBannerTextEn !== undefined) setEmergencyBannerTextEn(d.emergencyBannerTextEn)
    if (d.emergencyBannerTextUr !== undefined) setEmergencyBannerTextUr(d.emergencyBannerTextUr)
    if (d.blockR5TitleEn !== undefined) setBlockR5TitleEn(d.blockR5TitleEn)
    if (d.blockR5TitleUr !== undefined) setBlockR5TitleUr(d.blockR5TitleUr)
    if (d.blockR5DescEn !== undefined) setBlockR5DescEn(d.blockR5DescEn)
    if (d.blockR5DescUr !== undefined) setBlockR5DescUr(d.blockR5DescUr)
    if (d.blockR5MapsUrl !== undefined) setBlockR5MapsUrl(d.blockR5MapsUrl)
    if (d.blockR6TitleEn !== undefined) setBlockR6TitleEn(d.blockR6TitleEn)
    if (d.blockR6TitleUr !== undefined) setBlockR6TitleUr(d.blockR6TitleUr)
    if (d.blockR6DescEn !== undefined) setBlockR6DescEn(d.blockR6DescEn)
    if (d.blockR6DescUr !== undefined) setBlockR6DescUr(d.blockR6DescUr)
    if (d.blockR6MapsUrl !== undefined) setBlockR6MapsUrl(d.blockR6MapsUrl)
    if (d.blockR10TitleEn !== undefined) setBlockR10TitleEn(d.blockR10TitleEn)
    if (d.blockR10TitleUr !== undefined) setBlockR10TitleUr(d.blockR10TitleUr)
    if (d.blockR10DescEn !== undefined) setBlockR10DescEn(d.blockR10DescEn)
    if (d.blockR10DescUr !== undefined) setBlockR10DescUr(d.blockR10DescUr)
    if (d.blockR10MapsUrl !== undefined) setBlockR10MapsUrl(d.blockR10MapsUrl)

    // Section 12: External Links & Settings
    if (d.hmisLabUrl !== undefined) setHmisLabUrl(d.hmisLabUrl)
    if (d.donationGatewayUrl !== undefined) setDonationGatewayUrl(d.donationGatewayUrl)
    if (d.whatsappTimingsChannelUrl !== undefined) setWhatsappTimingsChannelUrl(d.whatsappTimingsChannelUrl)
    if (d.whatsappOfficialUrl !== undefined) setWhatsappOfficialUrl(d.whatsappOfficialUrl)
    if (d.canonicalBaseUrl !== undefined) setCanonicalBaseUrl(d.canonicalBaseUrl)
    if (d.seoTitleEn !== undefined) setSeoTitleEn(d.seoTitleEn)
    if (d.seoTitleUr !== undefined) setSeoTitleUr(d.seoTitleUr)
    if (d.seoDescEn !== undefined) setSeoDescEn(d.seoDescEn)

    // Section 9: Footer Architecture & Accreditation & Social
    if (d.footerMissionEn !== undefined) setFooterMissionEn(d.footerMissionEn)
    if (d.footerMissionUr !== undefined) setFooterMissionUr(d.footerMissionUr)
    if (d.footerVisionEn !== undefined) setVisionEn(d.footerVisionEn)
    if (d.footerVisionUr !== undefined) setVisionUr(d.footerVisionUr)
    if (d.contactAddressEn !== undefined) setContactAddressEn(d.contactAddressEn)
    if (d.contactAddressUr !== undefined) setContactAddressUr(d.contactAddressUr)
    if (d.contactHoursEn !== undefined) setContactHoursEn(d.contactHoursEn)
    if (d.contactHoursUr !== undefined) setContactHoursUr(d.contactHoursUr)
    if (d.phcLicenseNo !== undefined) setPhcLicenseNo(d.phcLicenseNo)
    if (d.phcLicenseCategory !== undefined) setPhcLicenseCategory(d.phcLicenseCategory)
    if (d.managementBoardEn !== undefined) setManagementBoardEn(d.managementBoardEn)
    if (d.socialFacebook !== undefined) setSocialFacebook(d.socialFacebook)
    if (d.socialFacebookDiagnostic !== undefined) setSocialFacebookDiagnostic(d.socialFacebookDiagnostic)
    if (d.socialInstagram !== undefined) setSocialInstagram(d.socialInstagram)
    if (d.socialYoutube !== undefined) setSocialYoutube(d.socialYoutube)
    if (d.socialLinkedin !== undefined) setSocialLinkedin(d.socialLinkedin)
    if (d.socialTiktok !== undefined) setSocialTiktok(d.socialTiktok)

    // Section 13: Tab 9 Public Pages
    if (d.contactEmergencyPhone !== undefined) setContactEmergencyPhone(d.contactEmergencyPhone)
    if (d.contactReceptionPhone !== undefined) setContactReceptionPhone(d.contactReceptionPhone)
    if (d.contactGoogleMapsUrl !== undefined) setContactGoogleMapsUrl(d.contactGoogleMapsUrl)
    if (d.contactOpdHoursEn !== undefined) setContactOpdHoursEn(d.contactOpdHoursEn)
    if (d.contactOpdHoursUr !== undefined) setContactOpdHoursUr(d.contactOpdHoursUr)
    if (d.donateBankTitle !== undefined) setDonateBankTitle(d.donateBankTitle)
    if (d.donateBankName !== undefined) setDonateBankName(d.donateBankName)
    if (d.donateAccountNo !== undefined) setDonateAccountNo(d.donateAccountNo)
    if (d.donateIban !== undefined) setDonateIban(d.donateIban)
    if (d.donateBranchCode !== undefined) setDonateBranchCode(d.donateBranchCode)
    if (d.donateZakatStatementEn !== undefined) setDonateZakatStatementEn(d.donateZakatStatementEn)
    if (d.donateZakatStatementUr !== undefined) setDonateZakatStatementUr(d.donateZakatStatementUr)
    if (d.donateAlkhidmatPortalUrl !== undefined) setDonateAlkhidmatPortalUrl(d.donateAlkhidmatPortalUrl)
    if (d.timingsHeaderNoteEn !== undefined) setTimingsHeaderNoteEn(d.timingsHeaderNoteEn)
    if (d.timingsHeaderNoteUr !== undefined) setTimingsHeaderNoteUr(d.timingsHeaderNoteUr)
    if (d.timingsSundayNoticeEn !== undefined) setTimingsSundayNoticeEn(d.timingsSundayNoticeEn)
    if (d.timingsSundayNoticeUr !== undefined) setTimingsSundayNoticeUr(d.timingsSundayNoticeUr)
    if (d.galleryTitleEn !== undefined) setGalleryTitleEn(d.galleryTitleEn)
    if (d.galleryTitleUr !== undefined) setGalleryTitleUr(d.galleryTitleUr)
    if (d.galleryNoticeEn !== undefined) setGalleryNoticeEn(d.galleryNoticeEn)
    if (d.galleryNoticeUr !== undefined) setGalleryNoticeUr(d.galleryNoticeUr)

    // Section 14: Collections (Doctors, Departments, Services, Campus Blocks)
    if (Array.isArray(d.doctorsList) && d.doctorsList.length > 0) setDoctorsList(d.doctorsList)
    if (Array.isArray(d.departmentsList) && d.departmentsList.length > 0) setDepartmentsList(d.departmentsList)
    if (Array.isArray(d.servicesList) && d.servicesList.length > 0) setServicesList(d.servicesList)
    if (Array.isArray(d.campusBlocksList) && d.campusBlocksList.length > 0) setCampusBlocksList(d.campusBlocksList)

    // Dynamic Page Sections (About, Careers, News)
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
    if (d.careerHeroImage !== undefined) setCareerHeroImage(d.careerHeroImage || '')
    if (d.careerBlockOrder !== undefined) setCareerBlockOrder(normalizeCareerBlockOrder(d.careerBlockOrder))
    if (Array.isArray(d.careerHeaderImages)) setCareerHeaderImages(d.careerHeaderImages)
    if (d.careerHeaderImagePosition !== undefined) setCareerHeaderImagePosition(normalizeImagePosition(d.careerHeaderImagePosition, 'bottom'))
    if (d.careerHeaderImageSize !== undefined) setCareerHeaderImageSize(normalizeImageSize(d.careerHeaderImageSize, 'balanced'))
    if (d.careerHeaderLogoMode !== undefined) setCareerHeaderLogoMode(normalizeCareerHeaderLogoMode(d.careerHeaderLogoMode, 'default'))
    if (d.careerHeaderLogoUrl !== undefined) setCareerHeaderLogoUrl(typeof d.careerHeaderLogoUrl === 'string' ? d.careerHeaderLogoUrl : '')
    if (d.careerHeaderLogoPosition !== undefined) setCareerHeaderLogoPosition(normalizeCareerHeaderLogoPosition(d.careerHeaderLogoPosition, 'top-center'))
    if (d.careerHeaderLogoSize !== undefined) setCareerHeaderLogoSize(normalizeCareerHeaderLogoSize(d.careerHeaderLogoSize, 'md'))
    if (d.careerGalleryHeadingEn !== undefined) setCareerGalleryHeadingEn(d.careerGalleryHeadingEn)
    if (d.careerGalleryHeadingUr !== undefined) setCareerGalleryHeadingUr(d.careerGalleryHeadingUr)
    if (Array.isArray(d.careerGalleryImages)) setCareerGalleryImages(d.careerGalleryImages)
    else if (typeof d.careerHeroImage === 'string' && d.careerHeroImage.trim() && !d.careerHeroImage.includes('/media/hospital/')) {
      setCareerGalleryImages([{ id: 'career-legacy-hero', url: d.careerHeroImage.trim() }])
    }
    if (d.careerGalleryImagePosition !== undefined) setCareerGalleryImagePosition(normalizeImagePosition(d.careerGalleryImagePosition, 'below-title'))
    if (d.careerGalleryImageSize !== undefined) setCareerGalleryImageSize(normalizeImageSize(d.careerGalleryImageSize, 'balanced'))
    if (Array.isArray(d.careerCvImages)) setCareerCvImages(d.careerCvImages)
    if (d.careerCvImagePosition !== undefined) setCareerCvImagePosition(normalizeImagePosition(d.careerCvImagePosition, 'bottom'))
    if (d.careerCvImageSize !== undefined) setCareerCvImageSize(normalizeImageSize(d.careerCvImageSize, 'balanced'))
    if (Array.isArray(d.careerHrImages)) setCareerHrImages(d.careerHrImages)
    if (d.careerHrImagePosition !== undefined) setCareerHrImagePosition(normalizeImagePosition(d.careerHrImagePosition, 'bottom'))
    if (d.careerHrImageSize !== undefined) setCareerHrImageSize(normalizeImageSize(d.careerHrImageSize, 'balanced'))
    if (d.newsBlockOrder !== undefined) setNewsBlockOrder(normalizeNewsBlockOrder(d.newsBlockOrder))
    if (Array.isArray(d.newsHeaderImages)) setNewsHeaderImages(d.newsHeaderImages)
    if (d.newsHeaderImagePosition !== undefined) setNewsHeaderImagePosition(normalizeImagePosition(d.newsHeaderImagePosition, 'bottom'))
    if (d.newsHeaderImageSize !== undefined) setNewsHeaderImageSize(normalizeImageSize(d.newsHeaderImageSize, 'balanced'))
    if (d.newsTitleEn !== undefined) setNewsTitleEn(d.newsTitleEn)
    if (d.newsTitleUr !== undefined) setNewsTitleUr(d.newsTitleUr)
    if (d.newsExcerptEn !== undefined) setNewsExcerptEn(d.newsExcerptEn)
    if (d.newsExcerptUr !== undefined) setNewsExcerptUr(d.newsExcerptUr)
    if (d.newsBadgeEn !== undefined) setNewsBadgeEn(d.newsBadgeEn)
    if (d.newsBadgeUr !== undefined) setNewsBadgeUr(d.newsBadgeUr)
    if (Array.isArray(d.careerSections) && d.careerSections.length > 0) setCareerSections(d.careerSections)
    if (Array.isArray(d.newsSections) && d.newsSections.length > 0) setNewsSections(d.newsSections)
    if (Array.isArray(d.newsArticles) && d.newsArticles.length > 0) setNewsArticles(d.newsArticles)
    if (d.newsBulletinsHeadingEn !== undefined) setNewsBulletinsHeadingEn(d.newsBulletinsHeadingEn)
    if (d.newsBulletinsHeadingUr !== undefined) setNewsBulletinsHeadingUr(d.newsBulletinsHeadingUr)
    if (d.careerCvHeadingEn !== undefined) setCareerCvHeadingEn(d.careerCvHeadingEn)
    if (d.careerCvHeadingUr !== undefined) setCareerCvHeadingUr(d.careerCvHeadingUr)
    if (d.careerCvBodyEn !== undefined) setCareerCvBodyEn(d.careerCvBodyEn)
    if (d.careerCvBodyUr !== undefined) setCareerCvBodyUr(d.careerCvBodyUr)
    if (d.careerHrHeadingEn !== undefined) setCareerHrHeadingEn(d.careerHrHeadingEn)
    if (d.careerHrHeadingUr !== undefined) setCareerHrHeadingUr(d.careerHrHeadingUr)


    // Extended Public Pages
    if (d.aboutMissionEn !== undefined) setAboutMissionEn(d.aboutMissionEn)
    if (d.aboutMissionUr !== undefined) setAboutMissionUr(d.aboutMissionUr)
    if (d.aboutVisionEn !== undefined) setAboutVisionEn(d.aboutVisionEn)
    if (d.aboutVisionUr !== undefined) setAboutVisionUr(d.aboutVisionUr)
    if (d.aboutHistoryEn !== undefined) setAboutHistoryEn(d.aboutHistoryEn)
    if (d.aboutHistoryUr !== undefined) setAboutHistoryUr(d.aboutHistoryUr)
    if (d.licensesPnacEn !== undefined) setLicensesPnacEn(d.licensesPnacEn)
    if (d.licensesPnacUr !== undefined) setLicensesPnacUr(d.licensesPnacUr)
    if (d.licensesPmdcEn !== undefined) setLicensesPmdcEn(d.licensesPmdcEn)
    if (d.licensesPmdcUr !== undefined) setLicensesPmdcUr(d.licensesPmdcUr)
    if (d.patientGuideDischargeEn !== undefined) setPatientGuideDischargeEn(d.patientGuideDischargeEn)
    if (d.patientGuideDischargeUr !== undefined) setPatientGuideDischargeUr(d.patientGuideDischargeUr)
    if (d.patientGuideVisitingUr !== undefined) setPatientGuideVisitingUr(d.patientGuideVisitingUr)
    if (d.patientGuideAdmissionUr !== undefined) setPatientGuideAdmissionUr(d.patientGuideAdmissionUr)
    if (d.careerNoticeUr !== undefined) setCareerNoticeUr(d.careerNoticeUr)
    if (d.impactSummaryUr !== undefined) setImpactSummaryUr(d.impactSummaryUr)
    if (d.impactZakatBeneficiariesEn !== undefined) setImpactZakatBeneficiariesEn(d.impactZakatBeneficiariesEn)
    if (d.impactZakatBeneficiariesUr !== undefined) setImpactZakatBeneficiariesUr(d.impactZakatBeneficiariesUr)
    if (d.impactAnnualPatientsCount !== undefined) setImpactAnnualPatientsCount(d.impactAnnualPatientsCount)
    if (d.contactUan !== undefined) setContactUan(d.contactUan)
    if (d.contactWhatsApp !== undefined) setContactWhatsApp(d.contactWhatsApp)
    if (d.legalPrivacyPolicyEn !== undefined) setLegalPrivacyPolicyEn(d.legalPrivacyPolicyEn)
    if (d.legalPrivacyPolicyUr !== undefined) setLegalPrivacyPolicyUr(d.legalPrivacyPolicyUr)
    if (d.legalTermsEn !== undefined) setLegalTermsEn(d.legalTermsEn)
    if (d.legalTermsUr !== undefined) setLegalTermsUr(d.legalTermsUr)
    if (d.legalPatientRightsEn !== undefined) setLegalPatientRightsEn(d.legalPatientRightsEn)
    if (d.legalPatientRightsUr !== undefined) setLegalPatientRightsUr(d.legalPatientRightsUr)
    if (d.eservicesPortalEn !== undefined) setEservicesPortalEn(d.eservicesPortalEn)
    if (d.eservicesPortalUr !== undefined) setEservicesPortalUr(d.eservicesPortalUr)
    if (d.eservicesHomeCollectionPhone !== undefined) setEservicesHomeCollectionPhone(d.eservicesHomeCollectionPhone)
    if (d.careerContactPhone !== undefined) setCareerContactPhone(d.careerContactPhone)
    if (d.careerContactEmail !== undefined) setCareerContactEmail(d.careerContactEmail)
    if (d.portalHmisUrl !== undefined) setPortalHmisUrl(d.portalHmisUrl)
    if (d.portalLoginNoticeEn !== undefined) setPortalLoginNoticeEn(d.portalLoginNoticeEn)
    if (d.portalLoginNoticeUr !== undefined) setPortalLoginNoticeUr(d.portalLoginNoticeUr)
    if (d.appointmentHelpline !== undefined) setAppointmentHelpline(d.appointmentHelpline)
    if (d.appointmentWhatsApp !== undefined) setAppointmentWhatsApp(d.appointmentWhatsApp)
    if (d.appointmentPolicyEn !== undefined) setAppointmentPolicyEn(d.appointmentPolicyEn)
    if (d.appointmentPolicyUr !== undefined) setAppointmentPolicyUr(d.appointmentPolicyUr)
    if (d.appointmentHeroBreadcrumbEn !== undefined) setAppointmentHeroBreadcrumbEn(d.appointmentHeroBreadcrumbEn)
    if (d.appointmentHeroBreadcrumbUr !== undefined) setAppointmentHeroBreadcrumbUr(d.appointmentHeroBreadcrumbUr)
    if (d.appointmentHeroTitleEn !== undefined) setAppointmentHeroTitleEn(d.appointmentHeroTitleEn)
    if (d.appointmentHeroTitleUr !== undefined) setAppointmentHeroTitleUr(d.appointmentHeroTitleUr)
    if (d.appointmentHeroSubtitleEn !== undefined) setAppointmentHeroSubtitleEn(d.appointmentHeroSubtitleEn)
    if (d.appointmentHeroSubtitleUr !== undefined) setAppointmentHeroSubtitleUr(d.appointmentHeroSubtitleUr)
    if (d.appointmentHeroHoursEn !== undefined) setAppointmentHeroHoursEn(d.appointmentHeroHoursEn)
    if (d.appointmentHeroHoursUr !== undefined) setAppointmentHeroHoursUr(d.appointmentHeroHoursUr)
    if (d.appointmentArrivalNoteEn !== undefined) setAppointmentArrivalNoteEn(d.appointmentArrivalNoteEn)
    if (d.appointmentArrivalNoteUr !== undefined) setAppointmentArrivalNoteUr(d.appointmentArrivalNoteUr)
    if (d.appointmentGuidelinesTitleEn !== undefined) setAppointmentGuidelinesTitleEn(d.appointmentGuidelinesTitleEn)
    if (d.appointmentGuidelinesTitleUr !== undefined) setAppointmentGuidelinesTitleUr(d.appointmentGuidelinesTitleUr)
    if (d.appointmentGuidelinesBodyEn !== undefined) setAppointmentGuidelinesBodyEn(d.appointmentGuidelinesBodyEn)
    if (d.appointmentGuidelinesBodyUr !== undefined) setAppointmentGuidelinesBodyUr(d.appointmentGuidelinesBodyUr)
    if (Array.isArray(d.appointmentSteps) && d.appointmentSteps.length > 0) setAppointmentSteps(d.appointmentSteps)
    if (Array.isArray(d.appointmentSpecialties) && d.appointmentSpecialties.length > 0) setAppointmentSpecialties(d.appointmentSpecialties)
    if (Array.isArray(d.appointmentTimings) && d.appointmentTimings.length > 0) setAppointmentTimings(d.appointmentTimings)
    if (d.locationsWayfindingEn !== undefined) setLocationsWayfindingEn(d.locationsWayfindingEn)
    if (d.locationsWayfindingUr !== undefined) setLocationsWayfindingUr(d.locationsWayfindingUr)

    // Section 15: Hospital Management Leadership & Committee Members
    if (d.managementLeadership && typeof d.managementLeadership === 'object') {
      setManagementData(d.managementLeadership)
    }
  }

  // Load authoritative database configuration on initial mount
  useEffect(() => {
    let isMounted = true

    // Auto-collapse sidebar on mobile and tablet screens
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsSidebarCollapsed(true)
    }

    // Always fetch live authoritative database configuration + fresh schedules from Schedule Manager
    Promise.all([
      safeApiFetch(`/api/admin/content-studio?t=${Date.now()}`, {
        cache: 'no-store',
        headers: getStaffAuthBearerHeaders(),
      }),
      safeApiFetch(`/api/public/doctors?t=${Date.now()}`, {
        cache: 'no-store',
      }).catch(() => null),
    ])
      .then(([result, liveDoctorsRes]) => {
        const data = result.data
        if (isMounted && result.ok && data?.success && data?.data && Object.keys(data.data).length > 0) {
          const studioPayload = { ...data.data }
          const liveDocs = Array.isArray(liveDoctorsRes?.data?.doctors) ? liveDoctorsRes.data.doctors : []
          if (liveDocs.length > 0 && Array.isArray(studioPayload.doctorsList)) {
            const byId = new Map<string, any>()
            const bySlug = new Map<string, any>()
            for (const ld of liveDocs) {
              if (!ld || typeof ld !== 'object') continue
              if (ld.id !== undefined) byId.set(String(ld.id), ld)
              if (typeof ld.slug === 'string' && ld.slug.trim()) {
                const s = ld.slug.toLowerCase().trim()
                bySlug.set(s, ld)
                bySlug.set(s.replace(/^dr-/, ''), ld)
              }
            }
            studioPayload.doctorsList = studioPayload.doctorsList.map((sd: any) => {
              if (!sd || typeof sd !== 'object') return sd
              const sSlug = typeof sd.slug === 'string' ? sd.slug.toLowerCase().trim() : ''
              const liveMatch = (sd.id !== undefined ? byId.get(String(sd.id)) : undefined) ||
                (sSlug ? bySlug.get(sSlug) || bySlug.get(sSlug.replace(/^dr-/, '')) : undefined)
              if (!liveMatch) return sd
              return {
                ...sd,
                ...(Array.isArray(liveMatch.opdSchedule) ? { opdSchedule: liveMatch.opdSchedule } : {}),
                ...(Array.isArray(liveMatch.statusTags) ? { statusTags: liveMatch.statusTags } : {}),
                ...(liveMatch.statusTagsDate ? { statusTagsDate: liveMatch.statusTagsDate } : {}),
                ...(liveMatch.appointmentNote !== undefined ? { appointmentNote: liveMatch.appointmentNote } : {}),
                ...(liveMatch.updatedAt ? { updatedAt: liveMatch.updatedAt } : {}),
              }
            })
          }
          applyLiveConfig(studioPayload)
          setIsDirty(false)
          setDirtyCount(0)
          try {
            const raw = JSON.stringify(studioPayload)
            localStorage.setItem(STORAGE_KEY, raw)
            localStorage.setItem('raazi_content_studio_draft', raw)
          } catch {}
        } else if (isMounted && !result.ok) {
          console.warn('[Website Content Studio] Live config load failed:', result.status, result.error)
        }
      })
      .catch((err) => {
        console.warn('[Website Content Studio] Failed to fetch live config:', err)
        try {
          const saved = localStorage.getItem(STORAGE_KEY)
          if (saved && isMounted) {
            applyLiveConfig(JSON.parse(saved))
          }
        } catch {}
      })
      .finally(() => {
        if (isMounted) setIsLoadingLiveConfig(false)
      })

  

  return () => {
      isMounted = false
    }
  }, [])

  // Centralized, complete website CMS payload builder
  const buildFullStudioPayload = (
    customDoctors?: Doctor[],
    customCareers?: DynamicCmsSection[],
    customNews?: DynamicCmsSection[],
    customAbout?: DynamicCmsSection[]
  ) => {
    return {
      bannerActive,
      bannerType,
      bannerTextEn,
      bannerTextUr,
      bannerLink,
      topBarPhone,
      topBarEmergencyBadgeEn,
      topBarEmergencyBadgeUr,
      topBarZakatBadgeEn,
      topBarZakatBadgeUr,
      heroEyebrowEn,
      heroEyebrowUr,
      missionHeadlineEn,
      missionHeadlineUr,
      visionStatementEn,
      visionStatementUr,
      primaryCtaLabelEn,
      primaryCtaLabelUr,
      primaryCtaUrl,
      secondaryCtaLabelEn,
      secondaryCtaLabelUr,
      secondaryCtaUrl,
      heroCtaRestoredV1: true,
      searchPlaceholderEn,
      searchPlaceholderUr,
      symptomTags,
      heroVideoEmbedId,
      slideAutoAdvanceSeconds,
      carouselSlides,
      featuredDoctorSlugs,
      hmisLabUrl,
      donationGatewayUrl,
      whatsappTimingsChannelUrl,
      whatsappOfficialUrl,
      canonicalBaseUrl,
      seoTitleEn,
      seoTitleUr,
      seoDescEn,
      doorstepCards,
      homeServicesHeadingEn,
      homeServicesHeadingUr,
      trustPillars,
      emergencyPhone,
      emergencyLandline,
      ambulanceHotline,
      emergencyBannerActive,
      emergencyBannerTextEn,
      emergencyBannerTextUr,
      blockR5TitleEn,
      blockR5TitleUr,
      blockR5DescEn,
      blockR5DescUr,
      blockR5MapsUrl,
      blockR6TitleEn,
      blockR6TitleUr,
      blockR6DescEn,
      blockR6DescUr,
      blockR6MapsUrl,
      blockR10TitleEn,
      blockR10TitleUr,
      blockR10DescEn,
      blockR10DescUr,
      blockR10MapsUrl,
      metric1Value,
      metric1LabelEn,
      metric1LabelUr,
      metric1DescEn,
      metric2Value,
      metric2LabelEn,
      metric2LabelUr,
      metric2DescEn,
      metric3Value,
      metric3LabelEn,
      metric3LabelUr,
      metric3DescEn,
      metric4Value,
      metric4LabelEn,
      metric4LabelUr,
      metric4DescEn,
      metric5Value,
      metric5LabelEn,
      metric5LabelUr,
      metric6Value,
      metric6LabelEn,
      metric6LabelUr,
      metric7Value,
      metric7LabelEn,
      metric7LabelUr,
      metric8Value,
      metric8LabelEn,
      metric8LabelUr,
      impactReportPdfUrl,
      footerMissionEn,
      footerMissionUr,
      footerVisionEn,
      footerVisionUr,
      contactAddressEn,
      contactAddressUr,
      contactHoursEn,
      contactHoursUr,
      phcLicenseNo,
      phcLicenseCategory,
      managementBoardEn,
      socialFacebook,
      socialFacebookDiagnostic,
      socialInstagram,
      socialYoutube,
      socialLinkedin,
      socialTiktok,
      contactEmergencyPhone,
      contactReceptionPhone,
      contactUan,
      contactWhatsApp,
      contactEmail,
      contactGoogleMapsUrl,
      contactOpdHoursEn,
      contactOpdHoursUr,
      donateBankTitle,
      donateBankName,
      donateAccountNo,
      donateIban,
      donateBranchCode,
      donateZakatStatementEn,
      donateZakatStatementUr,
      donateAlkhidmatPortalUrl,
      timingsHeaderNoteEn,
      timingsHeaderNoteUr,
      timingsSundayNoticeEn,
      timingsSundayNoticeUr,
      galleryTitleEn,
      galleryTitleUr,
      galleryNoticeEn,
      galleryNoticeUr,
      legalPrivacyPolicyEn,
      legalPrivacyPolicyUr,
      legalTermsEn,
      legalTermsUr,
      legalPatientRightsEn,
      legalPatientRightsUr,
      patientRightsCharterEn,
      disclaimerNoticeEn,
      privacyPolicyNoticeEn,
      termsOfServiceNoticeEn,
      eservicesPortalEn,
      eservicesPortalUr,
      eservicesHomeCollectionPhone,
      aboutIntroEn,
      aboutIntroUr,
      aboutMissionEn,
      aboutMissionUr,
      aboutVisionEn,
      aboutVisionUr,
      aboutHistoryEn,
      aboutHistoryUr,
      licensesPhcEn,
      licensesPnacEn,
      licensesPnacUr,
      licensesPmdcEn,
      licensesPmdcUr,
      patientGuideVisitingEn,
      patientGuideVisitingUr,
      patientGuideAdmissionEn,
      patientGuideAdmissionUr,
      patientGuideDischargeEn,
      patientGuideDischargeUr,
      careerNoticeEn,
      careerNoticeUr,
      careerContactPhone,
      careerContactEmail,
      portalHmisUrl,
      portalLoginNoticeEn,
      portalLoginNoticeUr,
      appointmentHelpline,
      appointmentWhatsApp,
      appointmentPolicyEn,
      appointmentPolicyUr,
      appointmentHeroBreadcrumbEn,
      appointmentHeroBreadcrumbUr,
      appointmentHeroTitleEn,
      appointmentHeroTitleUr,
      appointmentHeroSubtitleEn,
      appointmentHeroSubtitleUr,
      appointmentHeroHoursEn,
      appointmentHeroHoursUr,
      appointmentArrivalNoteEn,
      appointmentArrivalNoteUr,
      appointmentGuidelinesTitleEn,
      appointmentGuidelinesTitleUr,
      appointmentGuidelinesBodyEn,
      appointmentGuidelinesBodyUr,
      appointmentSteps,
      appointmentSpecialties,
      appointmentTimings,
      locationsWayfindingEn,
      locationsWayfindingUr,
      impactSummaryEn,
      impactSummaryUr,
      impactZakatBeneficiariesEn,
      impactZakatBeneficiariesUr,
      impactAnnualPatientsCount,
      managementLeadership: managementData,
      doctorsList: customDoctors || doctorsList,
      departmentsList,
      servicesList,
      campusBlocksList,
      navPrimaryItems,
      specialtiesNavList,
      clinicalServicesDropdown,
      homeServicesDropdown,
      patientPortalNavItems,
      hospitalOverviewNavItems,
      mobileBottomNavItems,
      aboutSections: (customAbout as any) || aboutSections,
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
      careerBlockOrder,
      careerHeaderImages,
      careerHeaderImagePosition,
      careerHeaderImageSize,
      careerHeaderLogoMode,
      careerHeaderLogoUrl,
      careerHeaderLogoPosition,
      careerHeaderLogoSize,
      careerGalleryHeadingEn,
      careerGalleryHeadingUr,
      careerGalleryImages,
      careerGalleryImagePosition,
      careerGalleryImageSize,
      careerCvHeadingEn,
      careerCvHeadingUr,
      careerCvBodyEn,
      careerCvBodyUr,
      careerCvImages,
      careerCvImagePosition,
      careerCvImageSize,
      careerHrHeadingEn,
      careerHrHeadingUr,
      careerHrImages,
      careerHrImagePosition,
      careerHrImageSize,
      newsBlockOrder,
      newsHeaderImages,
      newsHeaderImagePosition,
      newsHeaderImageSize,
      newsTitleEn,
      newsTitleUr,
      newsExcerptEn,
      newsExcerptUr,
      newsBadgeEn,
      newsBadgeUr,
      newsBulletinsHeadingEn,
      newsBulletinsHeadingUr,
      newsArticles,
      careerSections: customCareers || careerSections,
      newsSections: customNews || newsSections,
    }
  }

  // Instant Doctor Synchronization across Server, Schedule Manager & All Devices
  const persistDoctorImmediate = async (updatedDoctor: Doctor, isNew = false) => {
    const stampedDoctor = {
      ...updatedDoctor,
      updatedAt: new Date().toISOString(),
    } as Doctor & { updatedAt: string }
    const nextDoctors = isNew
      ? [stampedDoctor, ...doctorsList.filter((d) => d.id !== stampedDoctor.id)]
      : doctorsList.map((d) => (d.id === stampedDoctor.id ? stampedDoctor : d))
    setDoctorsList(nextDoctors)
    const payload = {
      sectionName: `Consultant Profile: ${stampedDoctor.name}`,
      ...buildFullStudioPayload(nextDoctors),
      savedAt: new Date().toISOString(),
    }
    try {
      const raw = JSON.stringify(payload)
      localStorage.setItem(STORAGE_KEY, raw)
      localStorage.setItem('raazi_content_studio_draft', raw)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('raazi_cms_updated', { detail: payload }))
      }
    } catch {}

    try {
      setSaving(true)
      const res = await safeApiFetch('/api/admin/content-studio', {
        method: 'POST',
        cache: 'no-store',
        headers: getStaffAuthBearerHeaders(),
        body: JSON.stringify(payload),
      })
      if (res.ok && res.data?.success !== false) {
        setIsDirty(false)
        setToastType('success')
        setToastMessage(`✅ Synced & published profile for ${stampedDoctor.name} across all devices, Roster PDF & Schedule Manager!`)
      } else {
        throw new Error(res.error || res.data?.error || `HTTP ${res.status}`)
      }
    } catch (err: any) {
      setIsDirty(true)
      setToastType('error')
      setToastMessage(`❌ Server sync failed for ${stampedDoctor.name} (${err?.message || 'Auth/Network error'}). Other devices will NOT see this change until saved successfully.`)
    } finally {
      setSaving(false)
      setTimeout(() => setToastMessage(null), 6000)
    }
  }

  // Instant save helper for dynamic sections (Careers & News)
  const handleSaveDynamicSections = async (pageType: 'careers' | 'news' | 'about') => {
    setSaving(true)
    setToastMessage(null)
    const pageLabel = pageType === 'careers' ? 'Careers Page (/career)' : pageType === 'news' ? 'News & Medical Camps (/news)' : 'About Us Page (/about)'
    const payload = {
      sectionName: `${pageLabel} Dynamic Sections`,
      ...buildFullStudioPayload(),
      savedAt: new Date().toISOString(),
    }
    try {
      const raw = JSON.stringify(payload)
      localStorage.setItem(STORAGE_KEY, raw)
      localStorage.setItem('raazi_content_studio_draft', raw)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('raazi_cms_updated', { detail: payload }))
      }
      const res = await safeApiFetch('/api/admin/content-studio', {
        method: 'POST',
        cache: 'no-store',
        headers: getStaffAuthBearerHeaders(),
        body: JSON.stringify(payload),
      })
      if (res.ok && res.data?.success !== false) {
        setIsDirty(false)
        setToastType('success')
        setToastMessage(`✅ Successfully saved and published dynamic sections for ${pageLabel} across all devices!`)
      } else {
        throw new Error(res.error || res.data?.error || `HTTP ${res.status}`)
      }
    } catch (err: any) {
      setIsDirty(true)
      setToastType('error')
      setToastMessage(`❌ Server sync failed for ${pageLabel} (${err?.message || 'Auth/Network error'}). Other devices will NOT see this change until saved successfully.`)
    } finally {
      setSaving(false)
      setTimeout(() => setToastMessage(null), 6000)
    }
  }

  const handleUpdateDynamicSection = (pageType: 'careers' | 'news', id: string, patch: Partial<DynamicCmsSection>) => {
    setIsDirty(true)
    if (pageType === 'careers') {
      setCareerSections(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s))
    } else {
      setNewsSections(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s))
    }
  }

  const handleToggleSectionVisibility = (pageType: 'careers' | 'news', id: string) => {
    setIsDirty(true)
    if (pageType === 'careers') {
      setCareerSections(prev => prev.map(s => s.id === id ? { ...s, isVisible: s.isVisible === false ? true : false } : s))
    } else {
      setNewsSections(prev => prev.map(s => s.id === id ? { ...s, isVisible: s.isVisible === false ? true : false } : s))
    }
  }

  const handleDeleteDynamicSection = (pageType: 'careers' | 'news', id: string) => {
    setIsDirty(true)
    if (pageType === 'careers') {
      setCareerSections(prev => prev.filter(s => s.id !== id))
    } else {
      setNewsSections(prev => prev.filter(s => s.id !== id))
    }
  }

  const handleMoveDynamicSection = (pageType: 'careers' | 'news', index: number, direction: 'up' | 'down') => {
    setIsDirty(true)
    const updater = (prev: DynamicCmsSection[]) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= prev.length) return prev
      const next = [...prev]
      const [moved] = next.splice(index, 1)
      if (moved) next.splice(targetIndex, 0, moved)
      return next.map((s, idx) => ({ ...s, order: idx + 1 }))
    }
    if (pageType === 'careers') {
      setCareerSections(updater)
    } else {
      setNewsSections(updater)
    }
  }

  const handleMoveCareerBlock = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1
    if (targetIdx < 0 || targetIdx >= careerBlockOrder.length) return
    const next = [...careerBlockOrder]
    const [moved] = next.splice(index, 1)
    if (moved) next.splice(targetIdx, 0, moved)
    setCareerBlockOrder(next)
    saveToLocalStorage()
  }

  const handleMoveNewsBlock = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1
    if (targetIdx < 0 || targetIdx >= newsBlockOrder.length) return
    const next = [...newsBlockOrder]
    const [moved] = next.splice(index, 1)
    if (moved) next.splice(targetIdx, 0, moved)
    setNewsBlockOrder(next)
    saveToLocalStorage()
  }

  // Auto-save draft to localStorage whenever critical state updates
  const saveToLocalStorage = () => {
    try {
      const payload = {
        ...buildFullStudioPayload(),
        savedAt: new Date().toISOString(),
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
      setIsDirty(true)
      setDirtyCount((prev) => prev + 1)
    } catch {
      // Storage full or unavailable
    }
  }

  // Handle Save Section / All (always sends complete canonical payload so other sections are never overwritten)
  const handleSaveSection = async (sectionName: string) => {
    setSaving(true)
    setToastMessage(null)

    try {
      const payload = {
        sectionName,
        ...buildFullStudioPayload(),
        savedAt: new Date().toISOString(),
      }

      // 1. Save to LocalStorage and notify live components
      const rawPayload = JSON.stringify(payload)
      localStorage.setItem(STORAGE_KEY, rawPayload)
      localStorage.setItem('raazi_content_studio_draft', rawPayload)
      publishLiveStudioSnapshot(payload)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('raazi_cms_updated', { detail: payload }))
      }

      // 2. Post to API
      const res = await safeApiFetch('/api/admin/content-studio', {
        method: 'POST',
        cache: 'no-store',
        headers: getStaffAuthBearerHeaders(),
        body: rawPayload,
      })

      if (!res.ok || res.data?.success === false) {
        throw new Error(res.error || res.data?.error || `Server returned HTTP ${res.status}`)
      }

      setIsDirty(false)
      setDirtyCount(0)
      setToastType('success')
      setToastMessage(`✅ Successfully saved and synchronized ${sectionName} across all devices & live production!`)
    } catch (err: any) {
      setIsDirty(true)
      setToastType('error')
      setToastMessage(`❌ Server sync failed for ${sectionName} (${err?.message || 'Auth/Network error'}). Other devices will NOT see this change until saved successfully.`)
    } finally {
      setSaving(false)
      setTimeout(() => setToastMessage(null), 6000)
    }
  }

  // Reset to Authoritative Code Defaults
  const handleResetToDefaults = () => {
    if (confirm('Are you sure you want to revert all changes back to authoritative code defaults? Any unsaved local edits will be discarded.')) {
      localStorage.removeItem(STORAGE_KEY)
      setDoctorsList(DOCTORS_DATA)
      setDepartmentsList(DEPARTMENTS_DATA)
      setServicesList(SERVICES_DATA)
      setCampusBlocksList(CAMPUS_BLOCKS)
      setManagementData(MANAGEMENT_LEADERSHIP)
      setBannerActive(false)
      setBannerTextEn('')
      setBannerTextUr('')
      setBannerLink('')
      setHeroEyebrowEn('Welcome to Al-Khidmat Raazi Hospital Rawalpindi.')
      setMissionHeadlineEn('To provide quality healthcare services at an affordable cost (not for profit)')
      setVisionStatementEn('A 250-bed tertiary care healthcare landmark on Chandni Chowk, Satellite Town, delivering compassionate clinical excellence to every patient regardless of financial means.')
      setPrimaryCtaLabelEn('Learn More')
      setPrimaryCtaLabelUr('مزید معلومات')
      setPrimaryCtaUrl('/about')
      setSecondaryCtaLabelEn('Our Management')
      setSecondaryCtaLabelUr('ہماری انتظامیہ')
      setSecondaryCtaUrl('/management')
      setHmisLabUrl('http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx')
      setDonationGatewayUrl('https://alkhidmat.org/donate')
      setWhatsappTimingsChannelUrl('https://whatsapp.com/channel/0029Vb025tC5fM5RkDWJpQ3w')
      setIsDirty(false)
      setDirtyCount(0)
      setToastType('success')
      setToastMessage('✅ Reset all modules to clean authoritative defaults.')
      setTimeout(() => setToastMessage(null), 4000)
    }
  }

  // Export Full Configuration as JSON
  const handleExportBackup = () => {
    try {
      const dataToExport = {
        exportedAt: new Date().toISOString(),
        bannerActive,
        bannerType,
        bannerTextEn,
        bannerTextUr,
        bannerLink,
        topBarPhone,
        topBarEmergencyBadgeEn,
        topBarEmergencyBadgeUr,
        topBarZakatBadgeEn,
        topBarZakatBadgeUr,
        heroEyebrowEn,
        heroEyebrowUr,
        missionHeadlineEn,
        missionHeadlineUr,
        visionStatementEn,
        visionStatementUr,
        primaryCtaLabelEn,
        primaryCtaLabelUr,
        primaryCtaUrl,
        secondaryCtaLabelEn,
        secondaryCtaLabelUr,
        secondaryCtaUrl,
        searchPlaceholderEn,
        searchPlaceholderUr,
        symptomTags,
        heroVideoEmbedId,
        slideAutoAdvanceSeconds,
        carouselSlides,
        featuredDoctorSlugs,
        metric1Value,
        metric1LabelEn,
        metric1LabelUr,
        metric2Value,
        metric2LabelEn,
        metric2LabelUr,
        metric3Value,
        metric3LabelEn,
        metric3LabelUr,
        metric4Value,
        metric4LabelEn,
        metric4LabelUr,
        homeServicesHeadingEn,
        homeServicesHeadingUr,
        doorstepCards,
        trustPillars,
        emergencyPhone,
        emergencyLandline,
        ambulanceHotline,
        emergencyBannerActive,
        emergencyBannerTextEn,
        emergencyBannerTextUr,
        blockR5TitleEn,
        blockR5TitleUr,
        blockR5DescEn,
        blockR5DescUr,
        blockR5MapsUrl,
        blockR6TitleEn,
        blockR6TitleUr,
        blockR6DescEn,
        blockR6DescUr,
        blockR6MapsUrl,
        blockR10TitleEn,
        blockR10TitleUr,
        blockR10DescEn,
        blockR10DescUr,
        blockR10MapsUrl,
        hmisLabUrl,
        donationGatewayUrl,
        whatsappTimingsChannelUrl,
        whatsappOfficialUrl,
        canonicalBaseUrl,
        seoTitleEn,
        seoDescEn,
        footerMissionEn,
        footerMissionUr,
        footerVisionEn,
        footerVisionUr,
        socialFacebookDiagnostic,
        socialTiktok,
        contactAddressEn,
        contactAddressUr,
        contactUan,
        contactEmail,
        contactHoursEn,
        contactHoursUr,
        phcLicenseNo,
        phcLicenseCategory,
        socialFacebook,
        socialYoutube,
        socialInstagram,
        socialLinkedin,
        aboutIntroEn,
        aboutIntroUr,
        managementBoardEn,
        licensesPhcEn,
        patientGuideVisitingEn,
        patientGuideAdmissionEn,
        careerNoticeEn,
        impactSummaryEn,
        patientRightsCharterEn,
        disclaimerNoticeEn,
        privacyPolicyNoticeEn,
        termsOfServiceNoticeEn,
        doctorsList,
        departmentsList,
        servicesList,
        campusBlocksList,
        managementLeadership: managementData,
        navPrimaryItems,
        specialtiesNavList,
        clinicalServicesDropdown,
        homeServicesDropdown,
        patientPortalNavItems,
        hospitalOverviewNavItems,
        mobileBottomNavItems,
        contactEmergencyPhone,
        contactReceptionPhone,
        contactGoogleMapsUrl,
        contactOpdHoursEn,
        contactOpdHoursUr,
        donateBankTitle,
        donateBankName,
        donateAccountNo,
        donateIban,
        donateBranchCode,
        donateZakatStatementEn,
        donateZakatStatementUr,
        donateAlkhidmatPortalUrl,
        timingsHeaderNoteEn,
        timingsHeaderNoteUr,
        timingsSundayNoticeEn,
        timingsSundayNoticeUr,
        galleryTitleEn,
        galleryTitleUr,
        galleryNoticeEn,
        galleryNoticeUr,
      }

      const jsonStr = JSON.stringify(dataToExport, null, 2)
      const blob = new Blob([jsonStr], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `raazi-website-cms-backup-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      setToastType('success')
      setToastMessage('✅ Website CMS configuration exported to JSON file!')
      setTimeout(() => setToastMessage(null), 4000)
    } catch {
      setToastType('error')
      setToastMessage('❌ Failed to export backup JSON.')
    }
  }

  // Import Full Configuration from JSON
  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string)
        if (parsed.bannerTextEn) setBannerTextEn(parsed.bannerTextEn)
        if (parsed.bannerTextUr) setBannerTextUr(parsed.bannerTextUr)
        if (parsed.missionHeadlineEn) setMissionHeadlineEn(parsed.missionHeadlineEn)
        if (parsed.missionHeadlineUr) setMissionHeadlineUr(parsed.missionHeadlineUr)
        if (parsed.visionStatementEn) setVisionStatementEn(parsed.visionStatementEn)
        if (parsed.visionStatementUr) setVisionStatementUr(parsed.visionStatementUr)
        if (parsed.hmisLabUrl) setHmisLabUrl(parsed.hmisLabUrl)
        if (parsed.donationGatewayUrl) setDonationGatewayUrl(parsed.donationGatewayUrl)
        if (parsed.whatsappTimingsChannelUrl) setWhatsappTimingsChannelUrl(parsed.whatsappTimingsChannelUrl)
        if (parsed.emergencyPhone) setEmergencyPhone(parsed.emergencyPhone)
        if (parsed.doctorsList && Array.isArray(parsed.doctorsList)) setDoctorsList(parsed.doctorsList)
        if (parsed.departmentsList && Array.isArray(parsed.departmentsList)) setDepartmentsList(parsed.departmentsList)
        if (parsed.servicesList && Array.isArray(parsed.servicesList)) setServicesList(parsed.servicesList)
        if (parsed.campusBlocksList && Array.isArray(parsed.campusBlocksList)) setCampusBlocksList(parsed.campusBlocksList)
        if (parsed.symptomTags && Array.isArray(parsed.symptomTags)) setSymptomTags(parsed.symptomTags)
        if (parsed.carouselSlides && Array.isArray(parsed.carouselSlides)) setCarouselSlides(parsed.carouselSlides)
        if (parsed.doorstepCards && Array.isArray(parsed.doorstepCards)) setDoorstepCards(parsed.doorstepCards)
        if (parsed.trustPillars && Array.isArray(parsed.trustPillars)) setTrustPillars(parsed.trustPillars)

        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed))
        setIsDirty(true)
        setDirtyCount((prev) => prev + 1)
        setToastType('success')
        setToastMessage('✅ Website CMS configuration successfully imported from JSON!')
        setTimeout(() => setToastMessage(null), 5000)
      } catch {
        setToastType('error')
        setToastMessage('❌ Invalid JSON file. Could not import.')
      }
    }
    reader.readAsText(file)
  }

  // Dynamic unique departments list from authoritative doctors directory
  const cmsDoctorDepartments = useMemo(() => {
    const map = new Map<string, string>()
    for (const d of doctorsList) {
      const name = (d.department || '').trim()
      if (name) {
        const key = (d.departmentSlug || name).toLowerCase()
        if (!map.has(key)) map.set(key, name)
      }
    }
    return Array.from(map.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label))
  }, [doctorsList])

  // Doctor Filters — also match slug, department, location, designation, bio and keep actively edited doctor visible
  const filteredDoctors = useMemo(() => {
    return doctorsList.filter((doc) => {
      if (editingDoctor && editingDoctor.id === doc.id) return true

      const q = doctorSearch.toLowerCase().trim()
      const matchesSearch =
        !q ||
        (doc.name || '').toLowerCase().includes(q) ||
        (doc.nameUr || '').toLowerCase().includes(q) ||
        (doc.slug || '').toLowerCase().replace(/-/g, ' ').includes(q) ||
        (doc.slug || '').toLowerCase().includes(q) ||
        (doc.specialty || '').toLowerCase().includes(q) ||
        (doc.department || '').toLowerCase().includes(q) ||
        (doc.displayLocationCode || '').toLowerCase().includes(q) ||
        (doc.designation || '').toLowerCase().includes(q) ||
        (doc.bioEn || '').toLowerCase().includes(q) ||
        Boolean(doc.qualifications && doc.qualifications.toLowerCase().includes(q))

      const targetDept = doctorDepartmentFilter.toLowerCase()
      const matchesDept =
        doctorDepartmentFilter === 'all' ||
        (doc.departmentSlug || '').toLowerCase() === targetDept ||
        (doc.department || '').toLowerCase().includes(targetDept)

      const isPilot =
        (Array.isArray(doc.opdSchedule) && doc.opdSchedule.length > 0) ||
        doc.scheduleStatus === 'approved' ||
        doc.id === 'dr-haroon-rashid' ||
        doc.id === 'dr-raffia-shahid'
      const matchesPilot =
        doctorPilotFilter === 'all' ||
        (doctorPilotFilter === 'pilot' && isPilot) ||
        (doctorPilotFilter === 'whatsapp' && !isPilot)

      return matchesSearch && matchesDept && matchesPilot
    })
  }, [doctorsList, doctorSearch, doctorDepartmentFilter, doctorPilotFilter, editingDoctor])

  // Sort Doctors
  const sortedDoctors = useMemo(() => {
    return [...filteredDoctors].sort((a, b) => {
      if (doctorSort === 'name') return a.name.localeCompare(b.name)
      if (doctorSort === 'dept') return a.department.localeCompare(b.department)
      if (doctorSort === 'room') return (a.displayLocationCode || '').localeCompare(b.displayLocationCode || '')
      return 0
    })
  }, [filteredDoctors, doctorSort])

  // Navigation Items Definition
  const navItems = [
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
    { id: 'facilities', label: '22. Facilities & Hierarchy', urLabel: '۲۲. سہولیات و بلڈنگز', icon: Building, sectionsCount: campusBlocksList.length },
    { id: 'external_links', label: '23. Lab Reports & External Portals', urLabel: '۲۳. بیرونی پورٹلز', icon: FileSpreadsheet, sectionsCount: 4 },
    { id: 'settings', label: '24. Website Settings & Header', urLabel: '۲۴. ویب سائٹ سیٹنگز', icon: Settings, sectionsCount: 5 },
    { id: 'footer', label: '25. Website Footer Architecture', urLabel: '۲۵. ویب سائٹ فوٹر', icon: ShieldCheck, sectionsCount: 4 },
    { id: 'pages', label: '26. All Pages Overview & Hub', urLabel: '۲۶. تمام پبلک صفحات', icon: Layers, sectionsCount: ALL_PUBLIC_PAGES.length },
    { id: 'staff_security', label: '27. Staff, Roles & Security', urLabel: '۲۷. اسٹاف، اختیارات و سیکیورٹی', icon: ShieldCheck, sectionsCount: 4 },
  ]

  // ═══════════════════════════════════════════════════════════════════════════
  // REUSABLE DYNAMIC SECTION STUDIOS: CAREERS & NEWS
  // ═══════════════════════════════════════════════════════════════════════════

  const renderCareersStudioContent = () => {
    const careerBlueprintBlocks = careerBlockOrder.map((blockId) => {
      if (blockId === 'header') {
        const imgs = resolveGalleryImages({ images: careerHeaderImages, imagePosition: careerHeaderImagePosition }, { includeHidden: true })
        const logoLabel =
          careerHeaderLogoMode === 'hidden'
            ? 'Hidden'
            : careerHeaderLogoMode === 'custom'
            ? `Custom (${careerHeaderLogoPosition})`
            : `Briefcase (${careerHeaderLogoPosition})`
        return {
          id: 'header',
          label: '1. Page Header & Introduction',
          description: `${careerTitleEn || 'Careers at Al-Khidmat Raazi Hospital'} · Icon: ${logoLabel}`,
          imageCount: imgs.length,
          imagePosition: careerHeaderImagePosition,
          onPositionChange: (pos: StudioImagePosition) => {
            setCareerHeaderImagePosition(pos)
            setIsDirty(true)
            setDirtyCount((p) => p + 1)
          },
          editDomId: 'career-block-header',
        }
      }
      if (blockId === 'hiring_gallery') {
        const imgs = resolveGalleryImages(
          {
            images: careerGalleryImages,
            imageUrl: careerHeroImage && !careerHeroImage.includes('/media/hospital/') ? careerHeroImage : null,
            imagePosition: careerGalleryImagePosition,
          },
          { includeHidden: true }
        )
        return {
          id: 'hiring_gallery',
          label: '2. Dedicated Hiring Announcements Gallery',
          description: careerGalleryHeadingEn || 'Current Hiring Announcements (#open-positions)',
          imageCount: imgs.length,
          imagePosition: careerGalleryImagePosition,
          onPositionChange: (pos: StudioImagePosition) => {
            setCareerGalleryImagePosition(pos)
            setIsDirty(true)
            setDirtyCount((p) => p + 1)
          },
          editDomId: 'career-block-hiring-gallery',
        }
      }
      if (blockId === 'dynamic_sections') {
        const totalDynImgs = careerSections.reduce(
          (sum, s) => sum + resolveGalleryImages(s, { includeHidden: true }).length,
          0
        )
        return {
          id: 'dynamic_sections',
          label: `3. Dynamic Vacancies & Programs (${careerSections.length})`,
          description: 'Reorderable vacancy cards — each supports 1 or multi-image galleries in any layout',
          imageCount: totalDynImgs,
          editDomId: 'career-block-sections',
          subItems: careerSections.map((sec, sIdx) => ({
            id: sec.id,
            title: sec.titleEn || `Section #${sIdx + 1}`,
            imageCount: resolveGalleryImages(sec, { includeHidden: true }).length,
            imagePosition: normalizeImagePosition(sec.imagePosition, 'bottom'),
            editDomId: `career-sec-${sec.id}`,
            onPositionChange: (pos: StudioImagePosition) =>
              handleUpdateDynamicSection('careers', sec.id, { imagePosition: pos }),
            onMoveUp: () => handleMoveDynamicSection('careers', sIdx, 'up'),
            onMoveDown: () => handleMoveDynamicSection('careers', sIdx, 'down'),
            canMoveUp: sIdx > 0,
            canMoveDown: sIdx < careerSections.length - 1,
          })),
        }
      }
      if (blockId === 'cv_submission') {
        const imgs = resolveGalleryImages({ images: careerCvImages, imagePosition: careerCvImagePosition }, { includeHidden: true })
        return {
          id: 'cv_submission',
          label: '4. CV Submission Information Card',
          description: careerCvHeadingEn || 'Submit Your CV for Upcoming Opportunities',
          imageCount: imgs.length,
          imagePosition: careerCvImagePosition,
          onPositionChange: (pos: StudioImagePosition) => {
            setCareerCvImagePosition(pos)
            setIsDirty(true)
            setDirtyCount((p) => p + 1)
          },
          editDomId: 'career-block-cv',
        }
      }
      const hrImgs = resolveGalleryImages({ images: careerHrImages, imagePosition: careerHrImagePosition }, { includeHidden: true })
      return {
        id: 'hr_contact',
        label: '5. Human Resources Contact Desk',
        description: careerHrHeadingEn || 'Connect with Human Resources',
        imageCount: hrImgs.length,
        imagePosition: careerHrImagePosition,
        onPositionChange: (pos: StudioImagePosition) => {
          setCareerHrImagePosition(pos)
          setIsDirty(true)
          setDirtyCount((p) => p + 1)
        },
        editDomId: 'career-block-hr',
      }
    })

    const isDefaultCareerOrder =
      JSON.stringify(careerBlockOrder) === JSON.stringify(DEFAULT_CAREER_BLOCK_ORDER)

    return (
      <div className="space-y-8">
        {/* Header & Quick Actions */}
        <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
          <div>
            <div className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-emerald-400" />
              <h3 className="text-base font-extrabold text-white">
                Careers & Medical Roster Engine (/career)
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {careerSections.length} Vacancies & Sections
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Upload 1 or multiple uncropped hiring posters, reorder page sections anywhere vertically, and choose where pictures sit inside every card.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href="/career"
              target="_blank"
              className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-sky-400 hover:text-white hover:bg-[#121B2F] flex items-center gap-1.5 transition-colors"
            >
              <span>View Live Page</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => handleSaveDynamicSections('careers')}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95"
            >
              <Save className="h-4 w-4" />
              <span>Save Careers Page</span>
            </button>
          </div>
        </div>

        {/* Visual Interactive Page Blueprint */}
        <PageLayoutBlueprint
          pagePath="/career"
          accent="emerald"
          blocks={careerBlueprintBlocks}
          isDefaultOrder={isDefaultCareerOrder}
          onMoveBlock={handleMoveCareerBlock}
          onResetOrder={() => {
            setCareerBlockOrder(DEFAULT_CAREER_BLOCK_ORDER)
            setIsDirty(true)
            setDirtyCount((p) => p + 1)
          }}
        />

        {/* 1. Page Header & Excerpt */}
        <div id="career-block-header" className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4 scroll-mt-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
            <Sparkles className="w-4 h-4" />
            <span>1. Career Page Header & Introduction</span>
          </div>

          {/* Header Top Icon / Briefcase Logo Manager */}
          <div className="p-4 rounded-xl bg-[#0B1221] border border-[#1E3050] space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Header Top Icon / Logo (Above Main Headline)
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Replace the briefcase badge with your own custom logo, change its position & size, or hide it completely from the public Careers page.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {careerHeaderLogoMode === 'hidden'
                  ? 'Hidden on Site'
                  : careerHeaderLogoMode === 'custom'
                  ? 'Custom Logo Active'
                  : 'Default Briefcase Icon'}
              </span>
            </div>

            {/* Logo Mode Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  { id: 'default', label: 'Default Briefcase Icon', desc: 'Clean green medical career badge' },
                  { id: 'custom', label: 'Custom Logo / Graphic', desc: 'Upload PNG/WebP or Raazi Seal' },
                  { id: 'hidden', label: 'Hide / Remove Icon', desc: 'Text heading only, no top icon' },
                ] as const
              ).map((opt) => {
                const active = careerHeaderLogoMode === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setCareerHeaderLogoMode(opt.id)
                      setIsDirty(true)
                      setDirtyCount((p) => p + 1)
                    }}
                    className={cn(
                      'text-left p-2.5 rounded-xl border transition-all',
                      active
                        ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-sm'
                        : 'bg-[#111B2E] border-[#1F3254] text-slate-300 hover:border-emerald-500/50'
                    )}
                  >
                    <div className="text-xs font-bold">{opt.label}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</div>
                  </button>
                )
              })}
            </div>

            {/* Custom Logo Uploader */}
            {careerHeaderLogoMode === 'custom' && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-[11px] font-semibold text-slate-300">
                    Upload or choose custom header logo
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCareerHeaderLogoUrl('/media/branding/alkhidmat-raazi-hospital-logo.webp')
                      setCareerHeaderLogoMode('custom')
                      setIsDirty(true)
                      setDirtyCount((p) => p + 1)
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-[11px] font-semibold text-emerald-300 transition-colors"
                  >
                    Use Raazi Hospital Seal
                  </button>
                </div>
                <StudioImageEditor
                  label="Custom Careers Header Logo"
                  value={careerHeaderLogoUrl}
                  onChange={(url) => {
                    setCareerHeaderLogoUrl(url || '')
                    if (url) setCareerHeaderLogoMode('custom')
                    setIsDirty(true)
                    setDirtyCount((p) => p + 1)
                  }}
                  aspect="square"
                  compact
                  fallbackUrl="/media/branding/alkhidmat-raazi-hospital-logo.webp"
                />
              </div>
            )}

            {/* Position & Size Controls (when visible) */}
            {careerHeaderLogoMode !== 'hidden' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                    Logo Placement on Header
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'top-center', label: 'Top Center' },
                        { id: 'top-left', label: 'Top Left' },
                        { id: 'top-right', label: 'Top Right' },
                        { id: 'inline', label: 'Beside Title' },
                        { id: 'below-title', label: 'Below Title' },
                      ] as const
                    ).map((posOpt) => (
                      <button
                        key={posOpt.id}
                        type="button"
                        onClick={() => {
                          setCareerHeaderLogoPosition(posOpt.id)
                          setIsDirty(true)
                          setDirtyCount((p) => p + 1)
                        }}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors',
                          careerHeaderLogoPosition === posOpt.id
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-[#131D31] text-slate-300 border-[#21355A] hover:border-emerald-500/50'
                        )}
                      >
                        {posOpt.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setCareerHeaderLogoMode('hidden')
                        setIsDirty(true)
                        setDirtyCount((p) => p + 1)
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-rose-500/40 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 transition-colors cursor-pointer"
                    >
                      Hide Logo
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                    Logo Frame Size
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'sm', label: 'Small' },
                        { id: 'md', label: 'Medium (Default)' },
                        { id: 'lg', label: 'Large' },
                      ] as const
                    ).map((szOpt) => (
                      <button
                        key={szOpt.id}
                        type="button"
                        onClick={() => {
                          setCareerHeaderLogoSize(szOpt.id)
                          setIsDirty(true)
                          setDirtyCount((p) => p + 1)
                        }}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors',
                          careerHeaderLogoSize === szOpt.id
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-[#131D31] text-slate-300 border-[#21355A] hover:border-emerald-500/50'
                        )}
                      >
                        {szOpt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Instant Mini Preview of Header Logo & Title */}
            <div className="p-3.5 rounded-xl bg-white text-neutral-900 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider font-bold text-slate-400">
                <span>Live Public Header Icon Preview</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-emerald-700">
                    {careerHeaderLogoMode === 'hidden'
                      ? 'hidden'
                      : `${careerHeaderLogoMode} · ${careerHeaderLogoPosition} · ${careerHeaderLogoSize}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCareerHeaderLogoMode(careerHeaderLogoMode === 'hidden' ? 'default' : 'hidden')
                      setIsDirty(true)
                      setDirtyCount((p) => p + 1)
                    }}
                    className={cn(
                      'px-2 py-0.5 rounded-md text-[10px] font-bold normal-case tracking-normal border transition-colors cursor-pointer',
                      careerHeaderLogoMode === 'hidden'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                    )}
                  >
                    {careerHeaderLogoMode === 'hidden' ? 'Show Icon' : 'Hide Icon'}
                  </button>
                </div>
              </div>
              {(() => {
                const iconBoxCls =
                  careerHeaderLogoSize === 'sm'
                    ? 'w-8 h-8'
                    : careerHeaderLogoSize === 'lg'
                    ? 'w-14 h-14'
                    : 'w-10 h-10'
                const iconNode =
                  careerHeaderLogoMode === 'hidden' ? null : careerHeaderLogoMode === 'custom' && careerHeaderLogoUrl ? (
                    <div className={cn('rounded-xl overflow-hidden border border-emerald-200 bg-emerald-50/50 flex items-center justify-center shrink-0', iconBoxCls)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={careerHeaderLogoUrl} alt="Career header logo" className="w-full h-full object-contain" />
                    </div>
                  ) : (
                    <div className={cn('rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0', iconBoxCls)}>
                      <svg className="w-1/2 h-1/2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect width="20" height="14" x="2" y="7" rx="2" ry="2" />
                        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                      </svg>
                    </div>
                  )
                const alignCls =
                  careerHeaderLogoPosition === 'top-left'
                    ? 'justify-start'
                    : careerHeaderLogoPosition === 'top-right'
                    ? 'justify-end'
                    : 'justify-center'
                return (
                  <div className="space-y-2 py-1 text-center">
                    {iconNode && (careerHeaderLogoPosition === 'top-center' || careerHeaderLogoPosition === 'top-left' || careerHeaderLogoPosition === 'top-right') && (
                      <div className={cn('flex', alignCls)}>{iconNode}</div>
                    )}
                    <div className="flex items-center justify-center gap-2.5 flex-wrap">
                      {iconNode && careerHeaderLogoPosition === 'inline' && iconNode}
                      <span className="text-sm font-bold text-neutral-900">
                        {careerTitleEn || 'Careers at Al-Khidmat Raazi Hospital'}
                      </span>
                    </div>
                    {iconNode && careerHeaderLogoPosition === 'below-title' && (
                      <div className="flex justify-center">{iconNode}</div>
                    )}
                  </div>
                )
              })()}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Headline (English)</label>
              <input
                type="text"
                value={careerTitleEn}
                onChange={(e) => {
                  setCareerTitleEn(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div dir="rtl">
              <label className="block text-xs font-semibold text-slate-300 mb-1">عنوان (اردو)</label>
              <input
                type="text"
                value={careerTitleUr}
                onChange={(e) => {
                  setCareerTitleUr(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white font-urdu focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Lead Excerpt (English)</label>
              <textarea
                rows={3}
                value={careerExcerptEn}
                onChange={(e) => {
                  setCareerExcerptEn(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div dir="rtl">
              <label className="block text-xs font-semibold text-slate-300 mb-1">تعارفی بیان (اردو)</label>
              <textarea
                rows={3}
                value={careerExcerptUr}
                onChange={(e) => {
                  setCareerExcerptUr(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200 font-urdu leading-relaxed focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="space-y-3">
            <ImagePositionPicker
              position={careerHeaderImagePosition}
              size={careerHeaderImageSize}
              onPositionChange={(pos) => {
                setCareerHeaderImagePosition(pos)
                setIsDirty(true)
                setDirtyCount((p) => p + 1)
              }}
              onSizeChange={(sz) => {
                setCareerHeaderImageSize(sz)
                setIsDirty(true)
                setDirtyCount((p) => p + 1)
              }}
              accent="emerald"
              label="Header Banner Picture Position (Optional)"
              previewTitle={careerTitleEn}
              previewText={careerExcerptEn}
              previewImages={careerHeaderImages}
            />
            <StudioGalleryEditor
              images={careerHeaderImages}
              onChange={(nextImages) => {
                setCareerHeaderImages(nextImages)
                if (nextImages.length > 0 && careerHeaderImagePosition === 'none') {
                  setCareerHeaderImagePosition('bottom')
                }
                setIsDirty(true)
                setDirtyCount((p) => p + 1)
              }}
              label="Header Banner Pictures (Optional 1 or Multiple Images)"
              hint="Attach pictures directly inside the top Careers Header Card and arrange them Left, Right, Top, Under Title, or Below Intro."
              folder="careers"
              accent="emerald"
            />
          </div>
        </div>

        {/* 2. Dedicated Hiring Announcements Showcase (#open-positions) */}
        <div id="career-block-hiring-gallery" className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4 scroll-mt-6">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <ImageIcon className="w-4 h-4" />
              <span>2. Current Hiring Announcements Gallery (#open-positions)</span>
            </div>
            <span className="text-[11px] text-slate-400">
              Move this entire gallery block anywhere on /career using the Visual Page Map above
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Showcase Heading (English)</label>
              <input
                type="text"
                value={careerGalleryHeadingEn}
                onChange={(e) => {
                  setCareerGalleryHeadingEn(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div dir="rtl">
              <label className="block text-xs font-semibold text-slate-300 mb-1">عنوان برائے اشتہارات (اردو)</label>
              <input
                type="text"
                value={careerGalleryHeadingUr}
                onChange={(e) => {
                  setCareerGalleryHeadingUr(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white font-urdu focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <ImagePositionPicker
            position={careerGalleryImagePosition}
            size={careerGalleryImageSize}
            onPositionChange={(pos) => {
              setCareerGalleryImagePosition(pos)
              setIsDirty(true)
              setDirtyCount((p) => p + 1)
            }}
            onSizeChange={(sz) => {
              setCareerGalleryImageSize(sz)
              setIsDirty(true)
              setDirtyCount((p) => p + 1)
            }}
            accent="emerald"
            label="Hiring Cards Layout & Size (2–3+ Posters Auto-Center & Scale Larger)"
            previewTitle={careerGalleryHeadingEn}
            previewText="Hiring flyers & posters gallery (#open-positions)"
            previewImages={careerGalleryImages}
          />

          <StudioGalleryEditor
            images={careerGalleryImages}
            legacySingleUrl={careerHeroImage && !careerHeroImage.includes('/media/hospital/') ? careerHeroImage : null}
            legacyImagePosition={careerGalleryImagePosition}
            onChange={(nextImages) => {
              setCareerGalleryImages(nextImages)
              setCareerHeroImage(nextImages[0]?.url || '')
              if (nextImages.length > 0 && careerGalleryImagePosition === 'none') {
                setCareerGalleryImagePosition('below-title')
              }
              setIsDirty(true)
              setDirtyCount((p) => p + 1)
            }}
            label="Hiring Posts & Recruitment Pictures (Single or Multiple 4:5 Posters)"
            hint="Upload 1 hiring poster OR multiple active recruitment graphics shown under 'Current Hiring Announcements' on /career without any cropping."
            folder="careers"
            accent="emerald"
          />
        </div>

        {/* 3. Dynamic Career Vacancies Engine */}
        <div id="career-block-sections" className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4 scroll-mt-6">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <Layers className="w-4 h-4" />
              <span>3. Dynamic Vacancies & Opportunity Sections ({careerSections.length})</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <button
                type="button"
                onClick={() => handleAddCareerSectionPreset('mo')}
                className="px-2.5 py-1 rounded-lg bg-[#0c1824] border border-emerald-500/30 text-emerald-300 hover:text-white font-semibold cursor-pointer"
              >
                + Preset: Medical Officer
              </button>
              <button
                type="button"
                onClick={() => handleAddCareerSectionPreset('nurse')}
                className="px-2.5 py-1 rounded-lg bg-[#0c1824] border border-teal-500/30 text-teal-300 hover:text-white font-semibold cursor-pointer"
              >
                + Preset: Staff Nurse
              </button>
              <button
                type="button"
                onClick={() => handleAddCareerSectionPreset('cme')}
                className="px-2.5 py-1 rounded-lg bg-[#0c1824] border border-cyan-500/30 text-cyan-300 hover:text-white font-semibold cursor-pointer"
              >
                + Preset: CME / Training
              </button>
              <button
                type="button"
                onClick={() => handleAddCareerSectionPreset('blank')}
                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
              >
                + Add Blank Section
              </button>
            </div>
          </div>

          {careerSections.map((sec, index) => (
            <div
              key={sec.id}
              id={`career-sec-${sec.id}`}
              className="p-5 rounded-2xl bg-[#0b1324] border border-[#1c2c48] space-y-4 scroll-mt-6"
            >
              <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-[#1c2c48]">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold flex items-center justify-center font-mono">
                    {index + 1}
                  </span>
                  <span className="text-xs font-bold text-white">
                    {sec.titleEn || 'Untitled Vacancy'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    [{sec.badgeEn || 'Vacancy'}]
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleMoveDynamicSection('careers', index, 'up')}
                    disabled={index === 0}
                    className="p-1.5 rounded-lg bg-[#142038] hover:bg-[#1b2b48] text-slate-300 disabled:opacity-30 cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveDynamicSection('careers', index, 'down')}
                    disabled={index === careerSections.length - 1}
                    className="p-1.5 rounded-lg bg-[#142038] hover:bg-[#1b2b48] text-slate-300 disabled:opacity-30 cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleSectionVisibility('careers', sec.id)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer',
                      sec.isVisible !== false ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-400'
                    )}
                  >
                    {sec.isVisible !== false ? 'Visible' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteDynamicSection('careers', sec.id)}
                    className="p-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900 border border-rose-800/40 text-rose-300 hover:text-white cursor-pointer"
                    title="Delete Vacancy"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Headline (English)</label>
                  <input
                    type="text"
                    value={sec.titleEn}
                    onChange={(e) => handleUpdateDynamicSection('careers', sec.id, { titleEn: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs font-bold text-white focus:outline-none"
                  />
                </div>
                <div dir="rtl">
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">عہدہ / عنوان (اردو)</label>
                  <input
                    type="text"
                    value={sec.titleUr || ''}
                    onChange={(e) => handleUpdateDynamicSection('careers', sec.id, { titleUr: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs font-bold text-white font-urdu focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Department / Tag (English)</label>
                  <input
                    type="text"
                    value={sec.badgeEn || ''}
                    onChange={(e) => handleUpdateDynamicSection('careers', sec.id, { badgeEn: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-white focus:outline-none"
                  />
                </div>
                <div dir="rtl">
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">شعبہ (اردو)</label>
                  <input
                    type="text"
                    value={sec.badgeUr || ''}
                    onChange={(e) => handleUpdateDynamicSection('careers', sec.id, { badgeUr: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Vacancy Description / Requirements (English)</label>
                  <textarea
                    rows={4}
                    value={sec.contentEn}
                    onChange={(e) => handleUpdateDynamicSection('careers', sec.id, { contentEn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-slate-200 leading-relaxed focus:outline-none"
                  />
                </div>
                <div dir="rtl">
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">اہلیت و تفصیلات (اردو)</label>
                  <textarea
                    rows={4}
                    value={sec.contentUr || ''}
                    onChange={(e) => handleUpdateDynamicSection('careers', sec.id, { contentUr: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-slate-200 font-urdu leading-relaxed focus:outline-none"
                  />
                </div>
              </div>

              {/* Careers Section Pictures + Visual 6-Way Placement */}
              <div className="space-y-3">
                <ImagePositionPicker
                  position={sec.imagePosition}
                  size={sec.imageSize}
                  onPositionChange={(pos) => handleUpdateDynamicSection('careers', sec.id, { imagePosition: pos })}
                  onSizeChange={(sz) => handleUpdateDynamicSection('careers', sec.id, { imageSize: sz })}
                  accent="emerald"
                  label="Section Image Placement & Size"
                  previewTitle={sec.titleEn}
                  previewText={sec.contentEn}
                  previewImages={resolveGalleryImages(sec, { includeHidden: true })}
                />

                <StudioGalleryEditor
                  images={sec.images}
                  legacySingleUrl={sec.imageUrl}
                  legacyImagePosition={sec.imagePosition}
                  onChange={(nextImages) => {
                    handleUpdateDynamicSection('careers', sec.id, {
                      images: nextImages,
                      imageUrl: nextImages[0]?.url || null,
                      imagePosition:
                        nextImages.length === 0
                          ? 'none'
                          : !sec.imagePosition || sec.imagePosition === 'none'
                          ? 'bottom'
                          : sec.imagePosition,
                    })
                  }}
                  label="Section Hiring Pictures (Single or Multiple 4:5 Images)"
                  hint="Add 1 picture or a full set of open-position posters for this section. Supports Top, Under Title, Left, Right, or Bottom."
                  folder="careers"
                  accent="emerald"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">CTA Button Text</label>
                  <input
                    type="text"
                    value={sec.ctaTextEn || ''}
                    onChange={(e) => handleUpdateDynamicSection('careers', sec.id, { ctaTextEn: e.target.value })}
                    placeholder="e.g. Apply Now"
                    className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">CTA Target URL</label>
                  <input
                    type="text"
                    value={sec.ctaUrl || ''}
                    onChange={(e) => handleUpdateDynamicSection('careers', sec.id, { ctaUrl: e.target.value })}
                    placeholder="e.g. mailto:jobs@alkhidmat.com"
                    className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-white font-mono"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 4. CV Submission Section */}
        <div id="career-block-cv" className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4 scroll-mt-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
            <FileText className="w-4 h-4" />
            <span>4. CV Submission Information Card</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Card Heading (English)</label>
              <input
                type="text"
                value={careerCvHeadingEn}
                onChange={(e) => {
                  setCareerCvHeadingEn(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white focus:outline-none"
              />
            </div>
            <div dir="rtl">
              <label className="block text-xs font-semibold text-slate-300 mb-1">سرخی (اردو)</label>
              <input
                type="text"
                value={careerCvHeadingUr}
                onChange={(e) => {
                  setCareerCvHeadingUr(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white font-urdu focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Application Instructions (English)</label>
              <textarea
                rows={3}
                value={careerCvBodyEn}
                onChange={(e) => {
                  setCareerCvBodyEn(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200 leading-relaxed focus:outline-none"
              />
            </div>
            <div dir="rtl">
              <label className="block text-xs font-semibold text-slate-300 mb-1">ہدایات (اردو)</label>
              <textarea
                rows={3}
                value={careerCvBodyUr}
                onChange={(e) => {
                  setCareerCvBodyUr(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200 font-urdu leading-relaxed focus:outline-none"
              />
            </div>
          </div>

          <ImagePositionPicker
            position={careerCvImagePosition}
            size={careerCvImageSize}
            onPositionChange={(pos) => {
              setCareerCvImagePosition(pos)
              setIsDirty(true)
              setDirtyCount((p) => p + 1)
            }}
            onSizeChange={(sz) => {
              setCareerCvImageSize(sz)
              setIsDirty(true)
              setDirtyCount((p) => p + 1)
            }}
            accent="emerald"
            label="CV Submission Card Picture Position"
            previewTitle={careerCvHeadingEn}
            previewText={careerCvBodyEn}
            previewImages={careerCvImages}
          />
          <StudioGalleryEditor
            images={careerCvImages}
            onChange={(nextImages) => {
              setCareerCvImages(nextImages)
              if (nextImages.length > 0 && careerCvImagePosition === 'none') {
                setCareerCvImagePosition('bottom')
              }
              setIsDirty(true)
              setDirtyCount((p) => p + 1)
            }}
            label="CV Submission Card Pictures (Optional 1 or Multiple Images)"
            hint="Attach pictures or instructions graphics to the CV Submission card in any position."
            folder="careers"
            accent="emerald"
          />
        </div>

        {/* 5. Human Resources Contact Desk */}
        <div id="career-block-hr" className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4 scroll-mt-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
            <Phone className="w-4 h-4" />
            <span>5. Human Resources Recruitment Contacts</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Section Heading (English)</label>
              <input
                type="text"
                value={careerHrHeadingEn}
                onChange={(e) => {
                  setCareerHrHeadingEn(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
              />
            </div>
            <div dir="rtl">
              <label className="block text-xs font-semibold text-slate-300 mb-1">عنوان (اردو)</label>
              <input
                type="text"
                value={careerHrHeadingUr}
                onChange={(e) => {
                  setCareerHrHeadingUr(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">HR Direct Phone</label>
              <input
                type="text"
                value={careerContactPhone}
                onChange={(e) => {
                  setCareerContactPhone(e.target.value)
                  saveToLocalStorage()
                }}
                placeholder="051 4906611"
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono font-bold text-emerald-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Official Recruitment Email</label>
              <input
                type="email"
                value={careerContactEmail}
                onChange={(e) => {
                  setCareerContactEmail(e.target.value)
                  saveToLocalStorage()
                }}
                placeholder="jobs@alkhidmat.com"
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-emerald-400"
              />
            </div>
          </div>

          <ImagePositionPicker
            position={careerHrImagePosition}
            size={careerHrImageSize}
            onPositionChange={(pos) => {
              setCareerHrImagePosition(pos)
              setIsDirty(true)
              setDirtyCount((p) => p + 1)
            }}
            onSizeChange={(sz) => {
              setCareerHrImageSize(sz)
              setIsDirty(true)
              setDirtyCount((p) => p + 1)
            }}
            accent="emerald"
            label="HR Contact Card Picture Position"
            previewTitle={careerHrHeadingEn}
            previewText={`${careerContactPhone} · ${careerContactEmail}`}
            previewImages={careerHrImages}
          />
          <StudioGalleryEditor
            images={careerHrImages}
            onChange={(nextImages) => {
              setCareerHrImages(nextImages)
              if (nextImages.length > 0 && careerHrImagePosition === 'none') {
                setCareerHrImagePosition('bottom')
              }
              setIsDirty(true)
              setDirtyCount((p) => p + 1)
            }}
            label="HR Desk Card Pictures (Optional 1 or Multiple Images)"
            hint="Attach campus reception or HR desk images to the HR Contact block in any position."
            folder="careers"
            accent="emerald"
          />

          {/* Live Preview Card */}
          <div className="p-4 rounded-xl bg-[#090F1C] border border-[#17243B] space-y-2">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Live Website Direct Contact Mirror:</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#0e172a] border border-[#21355a] flex items-center gap-2 text-white">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <span className="block text-[10px] text-slate-400">HR Direct Phone</span>
                  <span className="font-mono font-bold text-emerald-300">{careerContactPhone}</span>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#0e172a] border border-[#21355a] flex items-center gap-2 text-white">
                <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <span className="block text-[10px] text-slate-400">Official HR Recruitment Email</span>
                  <span className="font-mono font-bold text-emerald-300">{careerContactEmail}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }


  const renderNewsStudioContent = () => {
    const newsBlueprintBlocks = newsBlockOrder.map((blockId) => {
      if (blockId === 'header') {
        const imgs = resolveGalleryImages({ images: newsHeaderImages, imagePosition: newsHeaderImagePosition }, { includeHidden: true })
        return {
          id: 'header',
          label: '1. News Page Main Header & Overview Card',
          description: newsTitleEn || 'Latest News & Medical Initiatives',
          imageCount: imgs.length,
          imagePosition: newsHeaderImagePosition,
          onPositionChange: (pos: StudioImagePosition) => {
            setNewsHeaderImagePosition(pos)
            setIsDirty(true)
            setDirtyCount((p) => p + 1)
          },
          editDomId: 'news-block-header',
        }
      }
      if (blockId === 'dynamic_sections') {
        const totalSecImgs = newsSections.reduce(
          (sum, s) => sum + resolveGalleryImages(s, { includeHidden: true }).length,
          0
        )
        return {
          id: 'dynamic_sections',
          label: `2. Featured Announcements & Dynamic Sections (${newsSections.length})`,
          description: 'Major health initiatives, project showcases & multi-photo albums',
          imageCount: totalSecImgs,
          editDomId: 'news-block-sections',
          subItems: newsSections.map((sec, sIdx) => ({
            id: sec.id,
            title: sec.titleEn || `Announcement #${sIdx + 1}`,
            imageCount: resolveGalleryImages(sec, { includeHidden: true }).length,
            imagePosition: normalizeImagePosition(sec.imagePosition, 'bottom'),
            editDomId: `news-sec-${sec.id}`,
            onPositionChange: (pos: StudioImagePosition) =>
              handleUpdateDynamicSection('news', sec.id, { imagePosition: pos }),
            onMoveUp: () => handleMoveDynamicSection('news', sIdx, 'up'),
            onMoveDown: () => handleMoveDynamicSection('news', sIdx, 'down'),
            canMoveUp: sIdx > 0,
            canMoveDown: sIdx < newsSections.length - 1,
          })),
        }
      }
      const totalArtImgs = newsArticles.reduce(
        (sum, a) => sum + resolveGalleryImages(a, { includeHidden: true }).length,
        0
      )
      return {
        id: 'bulletins',
        label: `3. Published Bulletins & Press Releases (${newsArticles.length})`,
        description: newsBulletinsHeadingEn || 'Published Bulletins & Press Releases',
        imageCount: totalArtImgs,
        editDomId: 'news-block-bulletins',
        subItems: newsArticles.map((art, aIdx) => ({
          id: art.id,
          title: art.titleEn || `Bulletin #${aIdx + 1}`,
          imageCount: resolveGalleryImages(art, { includeHidden: true }).length,
          imagePosition: normalizeImagePosition(art.imagePosition, 'bottom'),
          editDomId: `news-art-${art.id}`,
          onPositionChange: (pos: StudioImagePosition) => {
            setNewsArticles(newsArticles.map((a, i) => (i === aIdx ? { ...a, imagePosition: pos } : a)))
            setIsDirty(true)
            setDirtyCount((p) => p + 1)
          },
          onMoveUp: () => {
            if (aIdx === 0) return
            const next = [...newsArticles]
            const tmp = next[aIdx]!
            next[aIdx] = next[aIdx - 1]!
            next[aIdx - 1] = tmp
            setNewsArticles(next)
            setIsDirty(true)
            setDirtyCount((p) => p + 1)
          },
          onMoveDown: () => {
            if (aIdx === newsArticles.length - 1) return
            const next = [...newsArticles]
            const tmp = next[aIdx]!
            next[aIdx] = next[aIdx + 1]!
            next[aIdx + 1] = tmp
            setNewsArticles(next)
            setIsDirty(true)
            setDirtyCount((p) => p + 1)
          },
          canMoveUp: aIdx > 0,
          canMoveDown: aIdx < newsArticles.length - 1,
        })),
      }
    })

    const isDefaultNewsOrder =
      JSON.stringify(newsBlockOrder) === JSON.stringify(DEFAULT_NEWS_BLOCK_ORDER)

    return (
      <div className="space-y-8">
        {/* Header & Quick Actions */}
        <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
          <div>
            <div className="flex items-center gap-2">
              <Newspaper className="h-5 w-5 text-brand-red-400" />
              <h3 className="text-base font-extrabold text-white">
                Newsroom, Medical Camps & Press Releases Studio (/news)
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-brand-red-950/50 text-red-300 border border-brand-red-700/50">
                {newsSections.length} Dynamic + {newsArticles.length} Bulletins
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Manage single or multi-photo project galleries (like Raazi 5 / Raazi 7), reorder page sections anywhere vertically, and set picture placement on every news item.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href="/news"
              target="_blank"
              className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-sky-400 hover:text-white hover:bg-[#121B2F] flex items-center gap-1.5 transition-colors"
            >
              <span>View Live Page</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => handleSaveDynamicSections('news')}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-brand-red-700 hover:bg-brand-red-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95"
            >
              <Save className="h-4 w-4" />
              <span>Save Newsroom & Bulletins</span>
            </button>
          </div>
        </div>

        {/* Visual Interactive Page Blueprint */}
        <PageLayoutBlueprint
          pagePath="/news"
          accent="rose"
          blocks={newsBlueprintBlocks}
          isDefaultOrder={isDefaultNewsOrder}
          onMoveBlock={handleMoveNewsBlock}
          onResetOrder={() => {
            setNewsBlockOrder(DEFAULT_NEWS_BLOCK_ORDER)
            setIsDirty(true)
            setDirtyCount((p) => p + 1)
          }}
        />

        {/* 1. News Page Header Card */}
        <div id="news-block-header" className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4 scroll-mt-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-red-400">
            <Sparkles className="w-4 h-4" />
            <span>1. News Page Main Header & Overview Card</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Badge / Tag (English)</label>
              <input
                type="text"
                value={newsBadgeEn}
                onChange={(e) => {
                  setNewsBadgeEn(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white focus:outline-none"
              />
            </div>
            <div dir="rtl">
              <label className="block text-xs font-semibold text-slate-300 mb-1">ٹیگ / بیج (اردو)</label>
              <input
                type="text"
                value={newsBadgeUr}
                onChange={(e) => {
                  setNewsBadgeUr(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white font-urdu focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Headline (English)</label>
              <input
                type="text"
                value={newsTitleEn}
                onChange={(e) => {
                  setNewsTitleEn(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white focus:outline-none"
              />
            </div>
            <div dir="rtl">
              <label className="block text-xs font-semibold text-slate-300 mb-1">سرخی (اردو)</label>
              <input
                type="text"
                value={newsTitleUr}
                onChange={(e) => {
                  setNewsTitleUr(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white font-urdu focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Summary Description (English)</label>
              <textarea
                rows={3}
                value={newsExcerptEn}
                onChange={(e) => {
                  setNewsExcerptEn(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200 leading-relaxed focus:outline-none"
              />
            </div>
            <div dir="rtl">
              <label className="block text-xs font-semibold text-slate-300 mb-1">تفصیلی خلاصہ (اردو)</label>
              <textarea
                rows={3}
                value={newsExcerptUr}
                onChange={(e) => {
                  setNewsExcerptUr(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200 font-urdu leading-relaxed focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3">
            <ImagePositionPicker
              position={newsHeaderImagePosition}
              size={newsHeaderImageSize}
              onPositionChange={(pos) => {
                setNewsHeaderImagePosition(pos)
                setIsDirty(true)
                setDirtyCount((p) => p + 1)
              }}
              onSizeChange={(sz) => {
                setNewsHeaderImageSize(sz)
                setIsDirty(true)
                setDirtyCount((p) => p + 1)
              }}
              accent="rose"
              label="News Header Card Picture Position (Optional)"
              previewTitle={newsTitleEn}
              previewText={newsExcerptEn}
              previewImages={newsHeaderImages}
            />
            <StudioGalleryEditor
              images={newsHeaderImages}
              onChange={(nextImages) => {
                setNewsHeaderImages(nextImages)
                if (nextImages.length > 0 && newsHeaderImagePosition === 'none') {
                  setNewsHeaderImagePosition('bottom')
                }
                setIsDirty(true)
                setDirtyCount((p) => p + 1)
              }}
              label="News Header Banner Pictures (Optional 1 or Multiple Images)"
              hint="Add 1 or multiple header images directly inside the News Overview Card (Top, Under Title, Left, Right, or Below Text)."
              folder="news"
              accent="rose"
            />
          </div>
        </div>

        {/* 2. Featured Announcements & Initiatives (Dynamic Sections) */}
        <div id="news-block-sections" className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4 scroll-mt-6">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-red-400">
              <Sparkles className="w-4 h-4" />
              <span>2. Featured Announcements & Dynamic Sections ({newsSections.length})</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <button
                type="button"
                onClick={() => handleAddNewsSectionPreset('camp')}
                className="px-2.5 py-1 rounded-lg bg-[#1F1018] border border-rose-500/30 text-rose-300 hover:text-white font-semibold cursor-pointer"
              >
                + Preset: Free Camp
              </button>
              <button
                type="button"
                onClick={() => handleAddNewsSectionPreset('tech')}
                className="px-2.5 py-1 rounded-lg bg-[#0F1B2E] border border-sky-500/30 text-sky-300 hover:text-white font-semibold cursor-pointer"
              >
                + Preset: 4K Laparoscopy
              </button>
              <button
                type="button"
                onClick={() => handleAddNewsSectionPreset('advisory')}
                className="px-2.5 py-1 rounded-lg bg-[#0F201B] border border-emerald-500/30 text-emerald-300 hover:text-white font-semibold cursor-pointer"
              >
                + Preset: Health Advisory
              </button>
              <button
                type="button"
                onClick={() => handleAddNewsSectionPreset('blank')}
                className="px-3 py-1 rounded-lg bg-brand-red-700 hover:bg-brand-red-600 text-white font-bold cursor-pointer"
              >
                + Add Blank Announcement
              </button>
            </div>
          </div>

          {newsSections.map((sec, index) => (
            <div
              key={sec.id}
              id={`news-sec-${sec.id}`}
              className="p-5 rounded-2xl bg-[#0b1324] border border-[#1c2c48] space-y-4 scroll-mt-6"
            >
              <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-[#1c2c48]">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-brand-red-950/60 text-red-300 text-xs font-bold flex items-center justify-center font-mono border border-brand-red-700/50">
                    {index + 1}
                  </span>
                  <span className="text-xs font-bold text-white">
                    {sec.titleEn || 'Untitled Announcement'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    [{sec.badgeEn || 'News'}]
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleMoveDynamicSection('news', index, 'up')}
                    disabled={index === 0}
                    className="p-1.5 rounded-lg bg-[#142038] hover:bg-[#1b2b48] text-slate-300 disabled:opacity-30 cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveDynamicSection('news', index, 'down')}
                    disabled={index === newsSections.length - 1}
                    className="p-1.5 rounded-lg bg-[#142038] hover:bg-[#1b2b48] text-slate-300 disabled:opacity-30 cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleSectionVisibility('news', sec.id)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer',
                      sec.isVisible !== false ? 'bg-brand-red-950/60 text-red-300 border border-brand-red-700/50' : 'bg-slate-800 text-slate-400'
                    )}
                  >
                    {sec.isVisible !== false ? 'Visible' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteDynamicSection('news', sec.id)}
                    className="p-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900 border border-rose-800/40 text-rose-300 hover:text-white cursor-pointer"
                    title="Delete Announcement"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Headline (English)</label>
                  <input
                    type="text"
                    value={sec.titleEn}
                    onChange={(e) => handleUpdateDynamicSection('news', sec.id, { titleEn: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs font-bold text-white focus:outline-none"
                  />
                </div>
                <div dir="rtl">
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">خبر کی سرخی (اردو)</label>
                  <input
                    type="text"
                    value={sec.titleUr || ''}
                    onChange={(e) => handleUpdateDynamicSection('news', sec.id, { titleUr: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs font-bold text-white font-urdu focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Category / Tag (English)</label>
                  <input
                    type="text"
                    value={sec.badgeEn || ''}
                    onChange={(e) => handleUpdateDynamicSection('news', sec.id, { badgeEn: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-white focus:outline-none"
                  />
                </div>
                <div dir="rtl">
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">کیٹیگری (اردو)</label>
                  <input
                    type="text"
                    value={sec.badgeUr || ''}
                    onChange={(e) => handleUpdateDynamicSection('news', sec.id, { badgeUr: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Announcement Body (English)</label>
                  <textarea
                    rows={4}
                    value={sec.contentEn}
                    onChange={(e) => handleUpdateDynamicSection('news', sec.id, { contentEn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-slate-200 leading-relaxed focus:outline-none"
                  />
                </div>
                <div dir="rtl">
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">خبر کی تفصیلات (اردو)</label>
                  <textarea
                    rows={4}
                    value={sec.contentUr || ''}
                    onChange={(e) => handleUpdateDynamicSection('news', sec.id, { contentUr: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-slate-200 font-urdu leading-relaxed focus:outline-none"
                  />
                </div>
              </div>

              {/* News Section Pictures + Visual 6-Way Placement */}
              <div className="space-y-3">
                <ImagePositionPicker
                  position={sec.imagePosition}
                  size={sec.imageSize}
                  onPositionChange={(pos) => handleUpdateDynamicSection('news', sec.id, { imagePosition: pos })}
                  onSizeChange={(sz) => handleUpdateDynamicSection('news', sec.id, { imageSize: sz })}
                  accent="rose"
                  label="Announcement Image Placement & Size"
                  previewTitle={sec.titleEn}
                  previewText={sec.contentEn}
                  previewImages={resolveGalleryImages(sec, { includeHidden: true })}
                />

                <StudioGalleryEditor
                  images={sec.images}
                  legacySingleUrl={sec.imageUrl}
                  legacyImagePosition={sec.imagePosition}
                  onChange={(nextImages) => {
                    handleUpdateDynamicSection('news', sec.id, {
                      images: nextImages,
                      imageUrl: nextImages[0]?.url || null,
                      imagePosition:
                        nextImages.length === 0
                          ? 'none'
                          : !sec.imagePosition || sec.imagePosition === 'none'
                          ? 'bottom'
                          : sec.imagePosition,
                    })
                  }}
                  label="Announcement / Project Pictures (1 or Multiple Images)"
                  hint="Upload 1 photo or a complete project album (e.g. Raazi 5 / Raazi 7 updates)."
                  folder="news"
                  accent="rose"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">CTA Button Text</label>
                  <input
                    type="text"
                    value={sec.ctaTextEn || ''}
                    onChange={(e) => handleUpdateDynamicSection('news', sec.id, { ctaTextEn: e.target.value })}
                    placeholder="e.g. Read Advisory"
                    className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">CTA Target URL</label>
                  <input
                    type="text"
                    value={sec.ctaUrl || ''}
                    onChange={(e) => handleUpdateDynamicSection('news', sec.id, { ctaUrl: e.target.value })}
                    placeholder="e.g. /contact"
                    className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-white font-mono"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 3. Published Bulletins & Press Releases (Exact Parity with Live Site) */}
        <div id="news-block-bulletins" className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4 scroll-mt-6">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
              <Newspaper className="w-4 h-4" />
              <span>3. Published Bulletins & Press Releases ({newsArticles.length})</span>
            </div>
            <button
              type="button"
              onClick={() => {
                const newArticle: StudioNewsArticle = {
                  id: `news-art-${Date.now()}`,
                  titleEn: 'New Hospital Press Release & Health Advisory',
                  titleUr: 'نیا طبی اعلان و پریس ریلیز',
                  excerptEn: 'Detailed announcement regarding hospital initiatives, clinical facilities, and community health services.',
                  excerptUr: 'ہسپتال کی نئی طبی خدمات اور عوامی آگاہی سے متعلق اہم پریس ریلیز۔',
                  category: 'hospital_news',
                  categoryLabelEn: 'Hospital News',
                  categoryLabelUr: 'ہسپتال کی خبریں',
                  publishedAt: new Date().toISOString(),
                  isActive: true,
                  imagePosition: 'bottom',
                  imageSize: 'balanced',
                }
                setNewsArticles([...newsArticles, newArticle])
                saveToLocalStorage()
              }}
              className="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add Press Release / Bulletin</span>
            </button>
          </div>

          {/* Bulletins Section Heading (EN/UR) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-[#0c1424] border border-[#1b2b48]">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Section Heading on Website (English)</label>
              <input
                type="text"
                value={newsBulletinsHeadingEn}
                onChange={(e) => {
                  setNewsBulletinsHeadingEn(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs font-bold text-white focus:outline-none"
              />
            </div>
            <div dir="rtl">
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">سرخی برائے بیانات (اردو)</label>
              <input
                type="text"
                value={newsBulletinsHeadingUr}
                onChange={(e) => {
                  setNewsBulletinsHeadingUr(e.target.value)
                  saveToLocalStorage()
                }}
                className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs font-bold text-white font-urdu focus:outline-none"
              />
            </div>
          </div>

          {/* List of Published News Articles */}
          {newsArticles.map((art, idx) => {
            const artGallery = resolveGalleryImages(art, { includeHidden: true })
            const artPos = normalizeImagePosition(art.imagePosition, 'bottom')
            const artSize = normalizeImageSize(art.imageSize, 'balanced')
            const artCount = artGallery.length
            const artItemWidth =
              artSize === 'compact'
                ? 'w-24 sm:w-28'
                : artSize === 'full'
                ? artCount === 1
                  ? 'w-full max-w-[340px]'
                  : 'w-full sm:w-[47%] min-w-[190px]'
                : artCount === 1
                ? 'w-full max-w-[260px]'
                : artCount <= 3
                ? 'w-[46%] sm:w-[30%] min-w-[140px]'
                : 'w-[46%] sm:w-[22%] min-w-[120px]'
            const artThumbRow =
              artCount > 0 && artPos !== 'none' ? (
                <div className="flex flex-wrap justify-center items-start gap-2.5">
                  {artGallery.slice(0, 6).map((g, gi) => (
                    <div
                      key={g.id + gi}
                      className={cn(
                        'relative aspect-[4/5] rounded-lg overflow-hidden border border-slate-200 bg-slate-100',
                        artItemWidth
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={g.url} alt="" className="w-full h-full object-contain" />
                    </div>
                  ))}
                </div>
              ) : null

            return (
              <div
                key={art.id}
                id={`news-art-${art.id}`}
                className="p-5 rounded-2xl bg-[#0b1324] border border-[#1c2c48] space-y-4 shadow-sm scroll-mt-6"
              >
                <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-[#1c2c48]">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-sky-950/60 text-sky-300 text-xs font-bold flex items-center justify-center font-mono border border-sky-700/50">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-bold text-white">
                      {art.titleEn || 'Untitled Bulletin'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                      {art.categoryLabelEn || 'Hospital News'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (idx === 0) return
                        const next = [...newsArticles]
                        const temp = next[idx]!
                        next[idx] = next[idx - 1]!
                        next[idx - 1] = temp
                        setNewsArticles(next)
                        saveToLocalStorage()
                      }}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg bg-[#142038] hover:bg-[#1b2b48] text-slate-300 disabled:opacity-30 cursor-pointer"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (idx === newsArticles.length - 1) return
                        const next = [...newsArticles]
                        const temp = next[idx]!
                        next[idx] = next[idx + 1]!
                        next[idx + 1] = temp
                        setNewsArticles(next)
                        saveToLocalStorage()
                      }}
                      disabled={idx === newsArticles.length - 1}
                      className="p-1.5 rounded-lg bg-[#142038] hover:bg-[#1b2b48] text-slate-300 disabled:opacity-30 cursor-pointer"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = newsArticles.map((a, i) => i === idx ? { ...a, isActive: !a.isActive } : a)
                        setNewsArticles(next)
                        saveToLocalStorage()
                      }}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer',
                        art.isActive ? 'bg-sky-950/60 text-sky-300 border border-sky-500/40' : 'bg-slate-800 text-slate-400'
                      )}
                    >
                      {art.isActive ? 'Active' : 'Draft / Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Delete this published bulletin?')) {
                          const next = newsArticles.filter((_, i) => i !== idx)
                          setNewsArticles(next)
                          saveToLocalStorage()
                        }
                      }}
                      className="p-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900 border border-rose-800/40 text-rose-300 hover:text-white cursor-pointer"
                      title="Delete Bulletin"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Headline (English)</label>
                    <input
                      type="text"
                      value={art.titleEn}
                      onChange={(e) => {
                        const next = newsArticles.map((a, i) => i === idx ? { ...a, titleEn: e.target.value } : a)
                        setNewsArticles(next)
                        saveToLocalStorage()
                      }}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs font-bold text-white focus:outline-none"
                    />
                  </div>
                  <div dir="rtl">
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">خبر کی سرخی (اردو)</label>
                    <input
                      type="text"
                      value={art.titleUr || ''}
                      onChange={(e) => {
                        const next = newsArticles.map((a, i) => i === idx ? { ...a, titleUr: e.target.value } : a)
                        setNewsArticles(next)
                        saveToLocalStorage()
                      }}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs font-bold text-white font-urdu focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Summary / Excerpt (English)</label>
                    <textarea
                      rows={3}
                      value={art.excerptEn}
                      onChange={(e) => {
                        const next = newsArticles.map((a, i) => i === idx ? { ...a, excerptEn: e.target.value } : a)
                        setNewsArticles(next)
                        saveToLocalStorage()
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-slate-200 leading-relaxed focus:outline-none"
                    />
                  </div>
                  <div dir="rtl">
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">تفصیل / خلاصہ (اردو)</label>
                    <textarea
                      rows={3}
                      value={art.excerptUr || ''}
                      onChange={(e) => {
                        const next = newsArticles.map((a, i) => i === idx ? { ...a, excerptUr: e.target.value } : a)
                        setNewsArticles(next)
                        saveToLocalStorage()
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-slate-200 font-urdu leading-relaxed focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Category</label>
                    <select
                      value={art.category}
                      onChange={(e) => {
                        const cat = e.target.value as any
                        const labels: Record<string, { en: string; ur: string }> = {
                          hospital_news: { en: 'Hospital News', ur: 'ہسپتال کی خبریں' },
                          health_tips: { en: 'Health Advisory', ur: 'صحت عامہ کی آگاہی' },
                          community: { en: 'Free Medical Camp', ur: 'مفت طبی کیمپ' },
                          announcement: { en: 'Official Announcement', ur: 'سرکاری اعلان' },
                        }
                        const next = newsArticles.map((a, i) =>
                          i === idx
                            ? { ...a, category: cat, categoryLabelEn: labels[cat]?.en || 'News', categoryLabelUr: labels[cat]?.ur || 'خبریں' }
                            : a
                        )
                        setNewsArticles(next)
                        saveToLocalStorage()
                      }}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-white"
                    >
                      <option value="hospital_news">Hospital News</option>
                      <option value="community">Free Medical Camp / Community</option>
                      <option value="health_tips">Health Advisory</option>
                      <option value="announcement">Official Announcement</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Published Date (ISO or YYYY-MM-DD)</label>
                    <input
                      type="date"
                      value={art.publishedAt ? art.publishedAt.slice(0, 10) : ''}
                      onChange={(e) => {
                        const val = e.target.value ? new Date(e.target.value).toISOString() : new Date().toISOString()
                        const next = newsArticles.map((a, i) => i === idx ? { ...a, publishedAt: val } : a)
                        setNewsArticles(next)
                        saveToLocalStorage()
                      }}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-white font-mono"
                    />
                  </div>
                </div>

                {/* Visual 6-Way Position Picker + Frame Size for This Bulletin */}
                <ImagePositionPicker
                  position={artPos}
                  size={artSize}
                  onPositionChange={(pos) => {
                    const next = newsArticles.map((a, i) => i === idx ? { ...a, imagePosition: pos } : a)
                    setNewsArticles(next)
                    setIsDirty(true)
                    setDirtyCount((p) => p + 1)
                  }}
                  onSizeChange={(sz) => {
                    const next = newsArticles.map((a, i) => i === idx ? { ...a, imageSize: sz } : a)
                    setNewsArticles(next)
                    setIsDirty(true)
                    setDirtyCount((p) => p + 1)
                  }}
                  accent="sky"
                  label="Where Should Pictures Appear on This Bulletin Card & Article?"
                  showMiniPreview={false}
                />

                {/* Bulletin / Project Pictures (Single Image or Multiple Photos like Raazi 5 / Raazi 7) */}
                <StudioGalleryEditor
                  images={art.images}
                  legacySingleUrl={art.imageUrl}
                  legacyImagePosition={art.imagePosition}
                  onChange={(nextImages) => {
                    const next = newsArticles.map((a, i) =>
                      i === idx
                        ? {
                            ...a,
                            images: nextImages,
                            imageUrl: nextImages[0]?.url || null,
                            imagePosition:
                              nextImages.length === 0
                                ? ('none' as const)
                                : !a.imagePosition || a.imagePosition === 'none'
                                ? ('bottom' as const)
                                : a.imagePosition,
                          }
                        : a
                    )
                    setNewsArticles(next)
                    saveToLocalStorage()
                  }}
                  label="News / Project Pictures (Single Image or Multi-Photo Gallery)"
                  hint="Upload 1 photo OR select multiple project pictures (e.g. 10 photos of Raazi 5 / Raazi 7). Position them Top, Under Title, Left, Right, or Below."
                  folder="news"
                  accent="sky"
                />

                {/* Live Layout-Accurate Card Preview */}
                <div className="p-4 rounded-xl bg-white text-slate-900 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Live Website Bulletin Card Preview:
                    </span>
                    <span className="text-[10px] font-mono font-bold text-sky-700">
                      Position: {artPos} · Size: {artSize}
                    </span>
                  </div>

                  {artPos === 'top' && artThumbRow}

                  <div className={cn(artThumbRow && (artPos === 'left' || artPos === 'right') && 'grid grid-cols-12 gap-4 items-center')}>
                    {artThumbRow && artPos === 'left' && <div className="col-span-5">{artThumbRow}</div>}
                    <div className={cn('space-y-2', artThumbRow && (artPos === 'left' || artPos === 'right') && 'col-span-7')}>
                      <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-neutral-100 text-neutral-700 border border-neutral-200">
                          {art.categoryLabelEn}
                        </span>
                        <span className="text-xs text-neutral-500">
                          {new Date(art.publishedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-neutral-900">{art.titleEn}</h4>
                      {artPos === 'below-title' && artThumbRow}
                      <p className="text-xs text-neutral-600 leading-relaxed">{art.excerptEn}</p>
                      {artPos === 'bottom' && artThumbRow}
                    </div>
                    {artThumbRow && artPos === 'right' && <div className="col-span-5">{artThumbRow}</div>}
                  </div>

                  <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-xs">
                    <span className="font-semibold text-brand-red-700">Alkhidmat Rawalpindi</span>
                    <span className="text-neutral-500 font-medium inline-flex items-center gap-1">
                      Inquire with Reception <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }


  const renderAboutStudioContent = () => (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Building className="h-5 w-5 text-sky-400" />
            <h3 className="text-base font-extrabold text-white">
              About Us Page Studio (/about) — 2006 Origin & Dynamic Sections
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
              {aboutSections.length} Dynamic Sections
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Configure the 2006 foundation narrative, 250 beds non-profit model, Abu Bakr al-Razi heritage, PHC accreditations, and custom dynamic sections.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/about"
            target="_blank"
            className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-sky-400 hover:text-white hover:bg-[#121B2F] flex items-center gap-1.5 transition-colors"
          >
            <span>View Live Page</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => handleSaveDynamicSections('about')}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95"
          >
            <Save className="h-4 w-4" />
            <span>Save About Page</span>
          </button>
        </div>
      </div>

      {/* Page Header, Eyebrow & Hero Banner */}
      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <span className="text-xs font-bold text-sky-400 uppercase tracking-wider block">
          About Page Header & Institutional Identity
        </span>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Page Title (English)</label>
            <input
              type="text"
              value={aboutTitleEn}
              onChange={(e) => {
                setAboutTitleEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">صفحہ کا عنوان (اردو)</label>
            <input
              type="text"
              dir="rtl"
              value={aboutTitleUr}
              onChange={(e) => {
                setAboutTitleUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Authoritative 2006 Origin Story & Non-Profit Cost-Only Model (English)
            </label>
            <textarea
              rows={4}
              value={aboutIntroEn}
              onChange={(e) => {
                setAboutIntroEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white leading-relaxed"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">
              تاریخی پس منظر اور غیر منافع بخش ماڈل (اردو)
            </label>
            <textarea
              rows={4}
              dir="rtl"
              value={aboutIntroUr}
              onChange={(e) => {
                setAboutIntroUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white leading-relaxed font-urdu"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Heritage Headline (English)</label>
            <input
              type="text"
              value={aboutHeritageHeadingEn}
              onChange={(e) => {
                setAboutHeritageHeadingEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">تاریخی ورثہ ہیڈنگ (اردو)</label>
            <input
              type="text"
              dir="rtl"
              value={aboutHeritageHeadingUr}
              onChange={(e) => {
                setAboutHeritageHeadingUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">Abu Bakr al-Razi Legacy & Mission Body (English)</label>
            <textarea
              rows={3}
              value={aboutHeritageBodyEn}
              onChange={(e) => {
                setAboutHeritageBodyEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white leading-relaxed"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">ابوبکر محمد بن زکریا الرازی کا مشن و تعارف (اردو)</label>
            <textarea
              rows={3}
              dir="rtl"
              value={aboutHeritageBodyUr}
              onChange={(e) => {
                setAboutHeritageBodyUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white leading-relaxed font-urdu"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Hospital Mission Statement (English)</label>
            <textarea
              rows={2}
              value={aboutMissionEn}
              onChange={(e) => {
                setAboutMissionEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">ہسپتال مشن (اردو)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={aboutMissionUr}
              onChange={(e) => {
                setAboutMissionUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Hospital Vision Statement (English)</label>
            <textarea
              rows={2}
              value={aboutVisionEn}
              onChange={(e) => {
                setAboutVisionEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">ہسپتال ویژن (اردو)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={aboutVisionUr}
              onChange={(e) => {
                setAboutVisionUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">Page Hero Image</label>
            <StudioImageEditor
              value={aboutHeroImage}
              onChange={(newUrl) => {
                setAboutHeroImage(newUrl || '')
                saveToLocalStorage()
              }}
              label="About Us Hero Image"
              aspect="wide"
            />
          </div>
        </div>
      </div>

      {/* Preset Templates Quick Toolbar */}
      <div className="p-4 rounded-xl bg-[#060A14] border border-[#17243B] space-y-2">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
          One-Click About Us Section Templates / Presets:
        </span>
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <button
            type="button"
            onClick={() => handleAddAboutSectionPreset('alrazi')}
            className="px-3 py-1.5 rounded-lg bg-[#0F1B2E] border border-sky-500/30 hover:border-sky-400 text-sky-300 hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>+ Preset: Abu Bakr al-Razi Philosophy</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddAboutSectionPreset('shariah')}
            className="px-3 py-1.5 rounded-lg bg-[#0F1B2E] border border-emerald-500/30 hover:border-emerald-400 text-emerald-300 hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>+ Preset: 100% Shariah Patient Welfare</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddAboutSectionPreset('expansion')}
            className="px-3 py-1.5 rounded-lg bg-[#0F1B2E] border border-amber-500/30 hover:border-amber-400 text-amber-300 hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>+ Preset: 250 Beds Modernization Project</span>
          </button>
          <button
            type="button"
            onClick={handleAddAboutSection}
            className="px-3 py-1.5 rounded-lg bg-[#14233D] border border-slate-600 hover:border-slate-400 text-slate-200 hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>+ Add Blank Section</span>
          </button>
        </div>
      </div>

      {/* Dynamic Sections List */}
      <div className="space-y-6">
        {aboutSections.map((sec, idx) => (
          <div
            key={sec.id}
            className={cn(
              'p-5 rounded-2xl border transition-all space-y-4 shadow-lg',
              sec.isEnabled !== false
                ? 'bg-[#090F1C] border-[#17243B]'
                : 'bg-[#070b14]/60 border-[#141b29] opacity-75'
            )}
          >
            {/* Section Header Controls */}
            <div className="flex items-center justify-between border-b border-[#17243B] pb-3 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-lg bg-[#0B4F9E]/30 text-sky-300 border border-[#0B4F9E]/50 text-xs font-mono font-black">
                  #{idx + 1}
                </span>
                <span className="text-sm font-extrabold text-white">
                  {sec.titleEn || 'Untitled Section'}
                </span>
                {sec.badgeEn && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                    {sec.badgeEn}
                  </span>
                )}
              </div>

              {/* Action Toolbar */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMoveAboutSectionToTop(idx)}
                  title="Move to Very Top"
                  className="p-1.5 rounded-lg bg-[#060A14] border border-[#17243B] text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMoveAboutSection(idx, 'up')}
                  title="Move Up"
                  className="p-1.5 rounded-lg bg-[#060A14] border border-[#17243B] text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === aboutSections.length - 1}
                  onClick={() => handleMoveAboutSection(idx, 'down')}
                  title="Move Down"
                  className="p-1.5 rounded-lg bg-[#060A14] border border-[#17243B] text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === aboutSections.length - 1}
                  onClick={() => handleMoveAboutSectionToBottom(idx)}
                  title="Move to Very Bottom"
                  className="p-1.5 rounded-lg bg-[#060A14] border border-[#17243B] text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicateAboutSection(sec)}
                  title="Duplicate Section"
                  className="p-1.5 rounded-lg bg-[#060A14] border border-sky-800/40 text-sky-300 hover:text-white cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer px-2.5 py-1 rounded-lg bg-[#060A14] border border-[#17243B]">
                  <input
                    type="checkbox"
                    checked={sec.isEnabled !== false}
                    onChange={(e) => {
                      setAboutSections((prev) =>
                        prev.map((s) => (s.id === sec.id ? { ...s, isEnabled: e.target.checked } : s))
                      )
                      saveToLocalStorage()
                    }}
                    className="accent-sky-500 rounded"
                  />
                  <span>{sec.isEnabled !== false ? 'Visible' : 'Hidden'}</span>
                </label>
                <button
                  type="button"
                  onClick={() => handleDeleteAboutSection(sec.id)}
                  title="Delete Section"
                  className="p-1.5 rounded-lg bg-[#060A14] border border-rose-900/40 text-rose-400 hover:bg-rose-950/60 cursor-pointer transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Input Fields Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Section Title (English)
                </label>
                <input
                  type="text"
                  value={sec.titleEn}
                  onChange={(e) => {
                    setAboutSections((prev) =>
                      prev.map((s) => (s.id === sec.id ? { ...s, titleEn: e.target.value } : s))
                    )
                    saveToLocalStorage()
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#060A14] border border-[#17243B] text-xs text-white font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">
                  سیکشن کا عنوان (اردو)
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={sec.titleUr || ''}
                  onChange={(e) => {
                    setAboutSections((prev) =>
                      prev.map((s) => (s.id === sec.id ? { ...s, titleUr: e.target.value } : s))
                    )
                    saveToLocalStorage()
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#060A14] border border-[#17243B] text-xs text-white font-urdu"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Subtitle / Category (English)
                </label>
                <input
                  type="text"
                  value={sec.subtitleEn || ''}
                  onChange={(e) => {
                    setAboutSections((prev) =>
                      prev.map((s) => (s.id === sec.id ? { ...s, subtitleEn: e.target.value } : s))
                    )
                    saveToLocalStorage()
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#060A14] border border-[#17243B] text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">
                  ذیلی عنوان (اردو)
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={sec.subtitleUr || ''}
                  onChange={(e) => {
                    setAboutSections((prev) =>
                      prev.map((s) => (s.id === sec.id ? { ...s, subtitleUr: e.target.value } : s))
                    )
                    saveToLocalStorage()
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#060A14] border border-[#17243B] text-xs text-white font-urdu"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Badge Tag (EN)</label>
                <input
                  type="text"
                  value={sec.badgeEn || ''}
                  onChange={(e) => {
                    setAboutSections((prev) =>
                      prev.map((s) => (s.id === sec.id ? { ...s, badgeEn: e.target.value } : s))
                    )
                    saveToLocalStorage()
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#060A14] border border-[#17243B] text-xs text-sky-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">ٹیگ بیج (اردو)</label>
                <input
                  type="text"
                  dir="rtl"
                  value={sec.badgeUr || ''}
                  onChange={(e) => {
                    setAboutSections((prev) =>
                      prev.map((s) => (s.id === sec.id ? { ...s, badgeUr: e.target.value } : s))
                    )
                    saveToLocalStorage()
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#060A14] border border-[#17243B] text-xs text-sky-300 font-urdu"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Body Content (English)
                </label>
                <textarea
                  rows={3}
                  value={sec.contentEn}
                  onChange={(e) => {
                    setAboutSections((prev) =>
                      prev.map((s) => (s.id === sec.id ? { ...s, contentEn: e.target.value } : s))
                    )
                    saveToLocalStorage()
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#060A14] border border-[#17243B] text-xs text-white leading-relaxed"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">
                  تفصیلات (اردو)
                </label>
                <textarea
                  rows={3}
                  dir="rtl"
                  value={sec.contentUr || ''}
                  onChange={(e) => {
                    setAboutSections((prev) =>
                      prev.map((s) => (s.id === sec.id ? { ...s, contentUr: e.target.value } : s))
                    )
                    saveToLocalStorage()
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#060A14] border border-[#17243B] text-xs text-white leading-relaxed font-urdu"
                />
              </div>
            </div>

            {/* Layout, Image, and CTAs */}
            <div className="pt-3 border-t border-[#17243B] grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
              {/* Image Editor */}
              <div className="md:col-span-6 space-y-2">
                <label className="block text-xs font-bold text-sky-400">Section Photo / Banner</label>
                <StudioImageEditor
                  value={sec.imageUrl || ''}
                  onChange={(newUrl) => {
                    setAboutSections((prev) =>
                      prev.map((s) => (s.id === sec.id ? { ...s, imageUrl: newUrl } : s))
                    )
                    saveToLocalStorage()
                  }}
                  label={`About #${idx + 1} Image`}
                  aspect="wide"
                />
              </div>

              {/* Layout Position & Card Style */}
              <div className="md:col-span-6 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-sky-400 mb-1">
                    Image Layout Position on Page
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { pos: 'left', label: 'Image on Left' },
                      { pos: 'right', label: 'Image on Right' },
                      { pos: 'top', label: 'Top Banner' },
                      { pos: 'bottom', label: 'Bottom Banner' },
                      { pos: 'none', label: 'No Image (Text Only)' },
                    ].map((p) => (
                      <button
                        key={p.pos}
                        type="button"
                        onClick={() => {
                          setAboutSections((prev) =>
                            prev.map((s) => (s.id === sec.id ? { ...s, imagePosition: p.pos as any } : s))
                          )
                          saveToLocalStorage()
                        }}
                        className={cn(
                          'px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer text-center',
                          sec.imagePosition === p.pos
                            ? 'bg-sky-600 text-white border-sky-400 shadow-sm'
                            : 'bg-[#060A14] text-slate-300 border-[#17243B] hover:bg-[#101b2f]'
                        )}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">CTA Button Text</label>
                    <input
                      type="text"
                      value={sec.ctaTextEn || ''}
                      onChange={(e) => {
                        setAboutSections((prev) =>
                          prev.map((s) => (s.id === sec.id ? { ...s, ctaTextEn: e.target.value } : s))
                        )
                        saveToLocalStorage()
                      }}
                      placeholder="e.g. Learn More"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#060A14] border border-[#17243B] text-xs text-white font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">CTA Target URL</label>
                    <input
                      type="text"
                      value={sec.ctaUrl || ''}
                      onChange={(e) => {
                        setAboutSections((prev) =>
                          prev.map((s) => (s.id === sec.id ? { ...s, ctaUrl: e.target.value } : s))
                        )
                        saveToLocalStorage()
                      }}
                      placeholder="/about"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#060A14] border border-[#17243B] text-xs font-mono text-sky-400"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // DEDICATED FULL CONTENT STUDIO RENDERER: CONTACT & RECEPTION (/contact)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderContactStudioContent = () => (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Phone className="h-5 w-5 text-emerald-400" />
            <h3 className="text-base font-extrabold text-white">
              Contact & Helplines Studio (/contact)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Manage 24/7 Acute Emergency line, Main Reception UAN, WhatsApp desk, and departmental extensions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/contact" target="_blank" className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-sky-400 hover:text-white flex items-center gap-1.5">
            <span>View Live</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => handleSaveSection('Contact & Helpline Details')}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Save className="h-4 w-4" />
            <span>Save Contact Info</span>
          </button>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">24/7 Emergency Helpline Phone</label>
            <input
              type="text"
              value={contactEmergencyPhone}
              onChange={(e) => {
                setContactEmergencyPhone(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono font-bold text-rose-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Main Reception & UAN Desk</label>
            <input
              type="text"
              value={contactReceptionPhone}
              onChange={(e) => {
                setContactReceptionPhone(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono font-bold text-sky-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">WhatsApp Patient Desk</label>
            <input
              type="text"
              value={contactWhatsApp}
              onChange={(e) => {
                setContactWhatsApp(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono font-bold text-emerald-400"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-300 mb-1">Google Maps Navigation Location URL</label>
            <input
              type="text"
              value={contactGoogleMapsUrl}
              onChange={(e) => {
                setContactGoogleMapsUrl(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-sky-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">General OPD Timing Note (EN)</label>
            <input
              type="text"
              value={contactOpdHoursEn}
              onChange={(e) => {
                setContactOpdHoursEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">او پی ڈی اوقات نوٹ (اردو)</label>
            <input
              type="text"
              dir="rtl"
              value={contactOpdHoursUr}
              onChange={(e) => {
                setContactOpdHoursUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>
        </div>
      </div>
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // DEDICATED FULL CONTENT STUDIO RENDERER: DONATE & ZAKAT (/donate)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderDonateStudioContent = () => (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-emerald-400" />
            <h3 className="text-base font-extrabold text-white">
              Donate & Zakat Portal Studio (/donate)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Manage Shariah-compliant Zakat fund narrative, bank account numbers, IBANs, and official Alkhidmat donation gateway link.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/donate" target="_blank" className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-emerald-400 hover:text-white flex items-center gap-1.5">
            <span>View Live</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => handleSaveSection('Donate & Zakat Details')}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Save className="h-4 w-4" />
            <span>Save Donation Settings</span>
          </button>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">Official Alkhidmat Online Gateway Link</label>
            <input
              type="text"
              value={donateAlkhidmatPortalUrl}
              onChange={(e) => {
                setDonateAlkhidmatPortalUrl(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono font-bold text-emerald-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Bank Title</label>
            <input
              type="text"
              value={donateBankTitle}
              onChange={(e) => {
                setDonateBankTitle(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Bank Name</label>
            <input
              type="text"
              value={donateBankName}
              onChange={(e) => {
                setDonateBankName(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Account Number</label>
            <input
              type="text"
              value={donateAccountNo}
              onChange={(e) => {
                setDonateAccountNo(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-sky-400 font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">International IBAN</label>
            <input
              type="text"
              value={donateIban}
              onChange={(e) => {
                setDonateIban(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-sky-400"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">Shariah Compliance & Audit Statement (English)</label>
            <textarea
              rows={2}
              value={donateZakatStatementEn}
              onChange={(e) => {
                setDonateZakatStatementEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white leading-relaxed"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">شریعہ آڈٹ و زکوٰۃ بیان (اردو)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={donateZakatStatementUr}
              onChange={(e) => {
                setDonateZakatStatementUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white leading-relaxed font-urdu"
            />
          </div>
        </div>
      </div>
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // DEDICATED FULL CONTENT STUDIO RENDERER: PATIENT GUIDE (/patient-guide)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderPatientGuideStudioContent = () => (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-sky-400" />
            <h3 className="text-base font-extrabold text-white">
              Patient & Visitor Guide Studio (/patient-guide)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Configure step-by-step visitor instructions: OPD token acquisition, consulting rooms, lab sample collection, and inpatient admission rules.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/patient-guide" target="_blank" className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-sky-400 hover:text-white flex items-center gap-1.5">
            <span>View Live</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => handleSaveSection('Patient Inpatient Guide')}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Save className="h-4 w-4" />
            <span>Save Guide Settings</span>
          </button>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Visiting Hours Notice (English)</label>
            <textarea
              rows={2}
              value={patientGuideVisitingEn}
              onChange={(e) => {
                setPatientGuideVisitingEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">ملاقات کے اوقات (اردو)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={patientGuideVisitingUr}
              onChange={(e) => {
                setPatientGuideVisitingUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Inpatient Admission Protocol (English)</label>
            <textarea
              rows={2}
              value={patientGuideAdmissionEn}
              onChange={(e) => {
                setPatientGuideAdmissionEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">داخلے کا طریقہ کار (اردو)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={patientGuideAdmissionUr}
              onChange={(e) => {
                setPatientGuideAdmissionUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Discharge Protocol (English)</label>
            <textarea
              rows={2}
              value={patientGuideDischargeEn}
              onChange={(e) => {
                setPatientGuideDischargeEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">ڈسچارج کا طریقہ کار (اردو)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={patientGuideDischargeUr}
              onChange={(e) => {
                setPatientGuideDischargeUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>
        </div>
      </div>
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // DEDICATED FULL CONTENT STUDIO RENDERER: HUMANITARIAN IMPACT (/impact)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderImpactStudioContent = () => (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-rose-400" />
            <h3 className="text-base font-extrabold text-white">
              20 Years Humanitarian Impact Studio (/impact)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Configure 20 years of patient care statistics, Zakat beneficiaries count, annual treatments, and Vision 2030 tertiary expansion details.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/impact" target="_blank" className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-rose-400 hover:text-white flex items-center gap-1.5">
            <span>View Live</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => handleSaveSection('Humanitarian Impact Report')}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Save className="h-4 w-4" />
            <span>Save Impact Report</span>
          </button>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">Impact Milestones Summary (English)</label>
            <textarea
              rows={2}
              value={impactSummaryEn}
              onChange={(e) => {
                setImpactSummaryEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">فلاحی کارکردگی کا خلاصہ (اردو)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={impactSummaryUr}
              onChange={(e) => {
                setImpactSummaryUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Annual Treated Patients Metric</label>
            <input
              type="text"
              value={impactAnnualPatientsCount}
              onChange={(e) => {
                setImpactAnnualPatientsCount(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono font-bold text-emerald-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Annual Impact Audit Report (PDF URL)</label>
            <input
              type="text"
              value={impactReportPdfUrl}
              onChange={(e) => {
                setImpactReportPdfUrl(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-sky-400"
            />
          </div>
        </div>
      </div>
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // DEDICATED FULL CONTENT STUDIO RENDERER: LICENSES & ACCREDITATIONS (/licenses)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderLicensesStudioContent = () => (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-400" />
            <h3 className="text-base font-extrabold text-white">
              Licenses & Accreditations Studio (/licenses)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Verify Punjab Healthcare Commission (PHC Category-1 #39521), ISO 9001:2015, and PM&DC registration statements.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/licenses" target="_blank" className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-amber-400 hover:text-white flex items-center gap-1.5">
            <span>View Live</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => handleSaveSection('Licenses & Accreditations')}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Save className="h-4 w-4" />
            <span>Save Licenses</span>
          </button>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">Punjab Healthcare Commission (PHC) License Summary</label>
            <input
              type="text"
              value={licensesPhcEn}
              onChange={(e) => {
                setLicensesPhcEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">PNAC ISO 15189 Lab Accreditation (English)</label>
            <textarea
              rows={2}
              value={licensesPnacEn}
              onChange={(e) => {
                setLicensesPnacEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">پی این اے سی تصدیق (اردو)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={licensesPnacUr}
              onChange={(e) => {
                setLicensesPnacUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">PM&DC Specialist Verification Statement (English)</label>
            <textarea
              rows={2}
              value={licensesPmdcEn}
              onChange={(e) => {
                setLicensesPmdcEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">پی ایم ڈی سی تصدیق (اردو)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={licensesPmdcUr}
              onChange={(e) => {
                setLicensesPmdcUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>
        </div>
      </div>
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // DEDICATED FULL CONTENT STUDIO RENDERER: CAMPUS BLOCKS & WAYFINDING (/locations)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderLocationsStudioContent = () => (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-amber-400" />
            <h3 className="text-base font-extrabold text-white">
              Campus Blocks & Wayfinding Directory (/locations)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Manage navigation for Block R-5 (Emergency), Block R-6 (OPD & Diagnostic), and Block R-10 (Inpatient Wards & Surgery).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/locations" target="_blank" className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-amber-400 hover:text-white flex items-center gap-1.5">
            <span>View Live</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => handleSaveSection('Campus Locations')}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Save className="h-4 w-4" />
            <span>Save Campus Blocks</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-[#060A14] border border-[#17243B] space-y-2">
          <strong className="text-xs text-rose-400 block font-bold">Block R-5: Emergency & Triage</strong>
          <label className="block text-[11px] text-slate-400">Display Label</label>
          <input
            type="text"
            value={blockR5TitleEn}
            onChange={(e) => {
              setBlockR5TitleEn(e.target.value)
              saveToLocalStorage()
            }}
            className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#0c1424] text-xs text-white font-bold"
          />
          <label className="block text-[11px] text-slate-400">Google Maps Navigation Link</label>
          <input
            type="text"
            value={blockR5MapsUrl}
            onChange={(e) => {
              setBlockR5MapsUrl(e.target.value)
              saveToLocalStorage()
            }}
            className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#0c1424] text-xs font-mono text-sky-300"
          />
        </div>

        <div className="p-4 rounded-xl bg-[#060A14] border border-[#17243B] space-y-2">
          <strong className="text-xs text-sky-400 block font-bold">Block R-6: OPD & Diagnostic Center</strong>
          <label className="block text-[11px] text-slate-400">Display Label</label>
          <input
            type="text"
            value={blockR6TitleEn}
            onChange={(e) => {
              setBlockR6TitleEn(e.target.value)
              saveToLocalStorage()
            }}
            className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#0c1424] text-xs text-white font-bold"
          />
          <label className="block text-[11px] text-slate-400">Google Maps Navigation Link</label>
          <input
            type="text"
            value={blockR6MapsUrl}
            onChange={(e) => {
              setBlockR6MapsUrl(e.target.value)
              saveToLocalStorage()
            }}
            className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#0c1424] text-xs font-mono text-sky-300"
          />
        </div>

        <div className="p-4 rounded-xl bg-[#060A14] border border-[#17243B] space-y-2">
          <strong className="text-xs text-emerald-400 block font-bold">Block R-10: Inpatient Wards & Surgery</strong>
          <label className="block text-[11px] text-slate-400">Display Label</label>
          <input
            type="text"
            value={blockR10TitleEn}
            onChange={(e) => {
              setBlockR10TitleEn(e.target.value)
              saveToLocalStorage()
            }}
            className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#0c1424] text-xs text-white font-bold"
          />
          <label className="block text-[11px] text-slate-400">Google Maps Navigation Link</label>
          <input
            type="text"
            value={blockR10MapsUrl}
            onChange={(e) => {
              setBlockR10MapsUrl(e.target.value)
              saveToLocalStorage()
            }}
            className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#0c1424] text-xs font-mono text-sky-300"
          />
        </div>

        <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Wayfinding Instructions (English)</label>
            <textarea
              rows={2}
              value={locationsWayfindingEn}
              onChange={(e) => {
                setLocationsWayfindingEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">راستہ شناسی ہدایات (اردو)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={locationsWayfindingUr}
              onChange={(e) => {
                setLocationsWayfindingUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white font-urdu"
            />
          </div>
        </div>
      </div>
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // DEDICATED FULL CONTENT STUDIO RENDERER: E-SERVICES (/e-services)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderEServicesStudioContent = () => (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-sky-400" />
            <h3 className="text-base font-extrabold text-white">
              Doorstep E-Services & Home Care Studio (/e-services)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Manage home blood sampling booking numbers, medicine doorstep delivery, and online lab reporting guidance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/e-services" target="_blank" className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-sky-400 hover:text-white flex items-center gap-1.5">
            <span>View Live</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => handleSaveSection('E-Services')}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Save className="h-4 w-4" />
            <span>Save E-Services</span>
          </button>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Home Collection WhatsApp Line</label>
            <input
              type="text"
              value={eservicesHomeCollectionPhone}
              onChange={(e) => {
                setEservicesHomeCollectionPhone(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono font-bold text-emerald-400"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">E-Services Portal Notice (English)</label>
            <textarea
              rows={2}
              value={eservicesPortalEn}
              onChange={(e) => {
                setEservicesPortalEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">ای سروسز رہنمائی (اردو)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={eservicesPortalUr}
              onChange={(e) => {
                setEservicesPortalUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>
        </div>
      </div>
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // DEDICATED FULL CONTENT STUDIO RENDERER: OPD TIMINGS (/doctor-timings)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderTimingsStudioContent = () => (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-sky-400" />
            <h3 className="text-base font-extrabold text-white">
              Doctor OPD Timings Directory (/doctor-timings)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Manage daily schedule notices, Sunday OPD alerts, and WhatsApp channel updates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/doctor-timings" target="_blank" className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-sky-400 hover:text-white flex items-center gap-1.5">
            <span>View Live</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => handleSaveSection('OPD Timings Notices')}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Save className="h-4 w-4" />
            <span>Save Timings Notices</span>
          </button>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">OPD Schedule Notice Header (English)</label>
            <textarea
              rows={2}
              value={timingsHeaderNoteEn}
              onChange={(e) => {
                setTimingsHeaderNoteEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">او پی ڈی شیڈول ہیڈر نوٹ (اردو)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={timingsHeaderNoteUr}
              onChange={(e) => {
                setTimingsHeaderNoteUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white font-urdu"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">Official WhatsApp Daily Roster Channel URL</label>
            <input
              type="text"
              value={whatsappTimingsChannelUrl}
              onChange={(e) => {
                setWhatsappTimingsChannelUrl(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs font-mono text-emerald-400"
            />
          </div>
        </div>
      </div>
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // DEDICATED FULL CONTENT STUDIO RENDERER: APPOINTMENTS (/appointments)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderAppointmentsStudioContent = () => (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-sky-400" />
            <h3 className="text-base font-extrabold text-white">
              Appointments Guidelines Studio (/appointments)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Manage online appointment policies, consultation hotline, and WhatsApp scheduling link.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/appointments" target="_blank" className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-sky-400 hover:text-white flex items-center gap-1.5">
            <span>View Live</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => handleSaveSection('Appointments Policy')}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Save className="h-4 w-4" />
            <span>Save Appointments Policy</span>
          </button>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Appointments Scheduling Policy (English)</label>
            <textarea
              rows={3}
              value={appointmentPolicyEn}
              onChange={(e) => {
                setAppointmentPolicyEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">اپوائنٹمنٹ پالیسی (اردو)</label>
            <textarea
              rows={3}
              dir="rtl"
              value={appointmentPolicyUr}
              onChange={(e) => {
                setAppointmentPolicyUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white font-urdu"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Direct Appointment Hotline Phone</label>
            <input
              type="text"
              value={appointmentHelpline}
              onChange={(e) => {
                setAppointmentHelpline(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs font-mono font-bold text-rose-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Official WhatsApp Appointment Booking Link</label>
            <input
              type="text"
              value={appointmentWhatsApp}
              onChange={(e) => {
                setAppointmentWhatsApp(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs font-mono font-bold text-emerald-400"
            />
          </div>
        </div>
      </div>
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // DEDICATED FULL CONTENT STUDIO RENDERER: PATIENT DIGITAL PORTAL (/portal)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderPortalStudioContent = () => (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <LayoutTemplate className="h-5 w-5 text-sky-400" />
            <h3 className="text-base font-extrabold text-white">
              Patient Digital Portal Studio (/portal)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Configure electronic lab report search portal link and user onboarding instructions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/portal" target="_blank" className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-sky-400 hover:text-white flex items-center gap-1.5">
            <span>View Live</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => handleSaveSection('Portal Settings')}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Save className="h-4 w-4" />
            <span>Save Portal Settings</span>
          </button>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">Official HMIS Pathology Reports Search URL</label>
            <input
              type="text"
              value={portalHmisUrl}
              onChange={(e) => {
                setPortalHmisUrl(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs font-mono font-bold text-sky-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Portal Onboarding Notice (English)</label>
            <textarea
              rows={3}
              value={portalLoginNoticeEn}
              onChange={(e) => {
                setPortalLoginNoticeEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">پورٹل رہنمائی و تعارف (اردو)</label>
            <textarea
              rows={3}
              dir="rtl"
              value={portalLoginNoticeUr}
              onChange={(e) => {
                setPortalLoginNoticeUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white font-urdu"
            />
          </div>
        </div>
      </div>
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // DEDICATED FULL CONTENT STUDIO RENDERER: GALLERY (/gallery)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderGalleryStudioContent = () => (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-sky-400" />
            <h3 className="text-base font-extrabold text-white">
              Clinical & Campus Media Gallery (/gallery)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Manage hospital facility photographs, operating theaters, and diagnostic technology showcase.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/gallery" target="_blank" className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-sky-400 hover:text-white flex items-center gap-1.5">
            <span>View Live</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => handleSaveSection('Media Gallery')}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Save className="h-4 w-4" />
            <span>Save Gallery</span>
          </button>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Gallery Header Title (English)</label>
            <input
              type="text"
              value={galleryTitleEn}
              onChange={(e) => {
                setGalleryTitleEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">گیلری عنوان (اردو)</label>
            <input
              type="text"
              dir="rtl"
              value={galleryTitleUr}
              onChange={(e) => {
                setGalleryTitleUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>
        </div>
      </div>
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // DEDICATED FULL CONTENT STUDIO RENDERER: LEGAL POLICIES (/legal)
  // ═══════════════════════════════════════════════════════════════════════════
  const renderLegalStudioContent = () => (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] flex items-center justify-between flex-wrap gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-sky-400" />
            <h3 className="text-base font-extrabold text-white">
              Legal, Privacy & Patient Rights Studio (/legal)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Manage patient data privacy policies, website terms of service, and clinical disclaimers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/legal" target="_blank" className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#0c1424] text-xs font-semibold text-sky-400 hover:text-white flex items-center gap-1.5">
            <span>View Live</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => handleSaveSection('Legal Policies')}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Save className="h-4 w-4" />
            <span>Save Legal Policies</span>
          </button>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Patient Privacy Policy (English)</label>
            <textarea
              rows={3}
              value={legalPrivacyPolicyEn}
              onChange={(e) => {
                setLegalPrivacyPolicyEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">رازداری پالیسی (اردو)</label>
            <textarea
              rows={3}
              dir="rtl"
              value={legalPrivacyPolicyUr}
              onChange={(e) => {
                setLegalPrivacyPolicyUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Terms of Service (English)</label>
            <textarea
              rows={3}
              value={legalTermsEn}
              onChange={(e) => {
                setLegalTermsEn(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">شرائط و ضوابط (اردو)</label>
            <textarea
              rows={3}
              dir="rtl"
              value={legalTermsUr}
              onChange={(e) => {
                setLegalTermsUr(e.target.value)
                saveToLocalStorage()
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
            />
          </div>
        </div>
      </div>
    </div>
  )

  // Filtered sidebar items if user searches in sidebar (matches label, Urdu, id, and operational keywords)
  const navKeywords: Record<string, string[]> = {
    home: ['hero', 'buttons', 'learn more', 'management', 'mission', 'vision', 'banner', 'carousel', 'video', 'featured'],
    appointments: ['booking', 'token', 'receipt', 'opd', 'walk-in', 'walkin', 'pause', 'turn off', 'department step', 'hide doctor', 'fee', 'backup', 'pdf', 'cnic', 'policy', 'hotline', 'whatsapp', 'timings'],
    staff_security: ['password', 'rbac', 'permission', 'permissions', 'role', 'roles', 'hierarchy', 'admin', 'account', 'user', 'users', 'login', 'audit', 'security', 'reset'],
    careers: ['jobs', 'hiring', 'poster', 'logo', 'icon', 'briefcase', 'cv'],
    news: ['articles', 'gallery', 'raazi 5', 'raazi 7', 'projects', 'camp', 'updates'],
    settings: ['header', 'navbar', 'logo', 'theme', 'dark', 'seo', 'sitemap'],
    footer: ['links', 'copyright', 'address', 'social'],
  }

  const filteredNavItems = useMemo(() => {
    if (!sidebarSearch.trim()) return navItems
    const q = sidebarSearch.toLowerCase().trim()
    return navItems.filter((item) => {
      if (item.label.toLowerCase().includes(q) || item.urLabel.includes(q) || item.id.toLowerCase().includes(q)) return true
      const kws = navKeywords[item.id]
      return Boolean(kws && kws.some((k) => k.includes(q)))
    })
  }, [navItems, sidebarSearch])

  const navGroups = useMemo(
    () => [
      {
        id: 'core',
        label: 'Core Public Pages',
        ids: ['home', 'about', 'contact', 'donate', 'patient_guide', 'impact', 'management'],
      },
      {
        id: 'clinical',
        label: 'Clinical & Appointments',
        ids: ['appointments', 'doctors', 'departments', 'services', 'timings', 'emergency', 'eservices', 'portal'],
      },
      {
        id: 'media',
        label: 'Updates, Media & Campus',
        ids: ['careers', 'news', 'gallery', 'locations', 'facilities', 'licenses', 'legal', 'external_links'],
      },
      {
        id: 'system',
        label: 'System & Security',
        ids: ['settings', 'footer', 'pages', 'staff_security'],
      },
    ],
    []
  )

  const activeNavMeta = useMemo(
    () => navItems.find((i) => i.id === activeTab) || navItems[0]!,
    [navItems, activeTab]
  )

  // Global Cmd/Ctrl+K Quick Jump Command Palette shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const commandPaletteItems: CommandPaletteItem[] = useMemo(() => {
    const tabEntries: CommandPaletteItem[] = navItems.map((it) => ({
      id: `tab-${it.id}`,
      label: isUrdu ? it.urLabel : it.label,
      subtitle: it.id === 'staff_security'
        ? 'Passwords, custom role hierarchies & permission matrix'
        : it.id === 'appointments'
        ? 'Pause toggle, hide dept step, page copy, receipt & backups'
        : `Edit ${it.label.replace(/^\d+\.\s*/, '')}`,
      group: 'CMS Tabs (27)',
      icon: it.icon,
      keywords: navKeywords[it.id] || [],
      onSelect: () => {
        setActiveTab(it.id as StudioTab)
        setMobileSidebarOpen(false)
      },
    }))

    const quickActions: CommandPaletteItem[] = [
      {
        id: 'act-save-all',
        label: 'Save All Changes',
        subtitle: isDirty ? `${dirtyCount} pending edit(s) ready to publish` : 'Sync entire CMS configuration live',
        group: 'Quick Actions',
        icon: Save,
        keywords: ['save', 'publish', 'sync'],
        onSelect: () => handleSaveSection('Entire Website Configuration'),
      },
      {
        id: 'act-walkin',
        label: 'Open Staff Walk-In & Phone Booking Desk',
        subtitle: '/clinical-reception-portal?tab=walkin',
        group: 'Consoles & Live Links',
        icon: Users,
        keywords: ['walk-in', 'walkin', 'phone', 'reception', 'token', 'counter'],
        external: true,
        onSelect: () => window.open('/clinical-reception-portal?tab=walkin', '_blank', 'noopener,noreferrer'),
      },
      {
        id: 'act-reception',
        label: 'Open Reception & Queue Desk',
        subtitle: '/clinical-reception-portal',
        group: 'Consoles & Live Links',
        icon: Stethoscope,
        keywords: ['queue', 'roster', 'check-in', 'pdf', 'reception'],
        external: true,
        onSelect: () => window.open('/clinical-reception-portal', '_blank', 'noopener,noreferrer'),
      },
      {
        id: 'act-schedule',
        label: 'Open Doctor Schedule Manager',
        subtitle: '/raazi-operations/schedule-manager',
        group: 'Consoles & Live Links',
        icon: CalendarClock,
        keywords: ['roster', 'doctors', 'timings', 'schedule', 'pdf'],
        onSelect: () => { window.location.href = '/raazi-operations/schedule-manager' },
      },
      {
        id: 'act-live-site',
        label: 'Open Live Public Website',
        subtitle: 'https://alkhidmatraazi.com',
        group: 'Consoles & Live Links',
        icon: ExternalLink,
        keywords: ['live', 'preview', 'public'],
        external: true,
        onSelect: () => window.open('/', '_blank', 'noopener,noreferrer'),
      },
      {
        id: 'act-toggle-lang',
        label: isUrdu ? 'Switch CMS Preview to English' : 'Switch CMS Preview to اردو',
        group: 'Quick Actions',
        icon: Globe,
        keywords: ['language', 'urdu', 'english', 'rtl'],
        onSelect: () => setPreviewLanguage((p) => (p === 'en' ? 'ur' : 'en')),
      },
      {
        id: 'act-export',
        label: 'Export Full CMS Backup JSON',
        group: 'Quick Actions',
        icon: Download,
        keywords: ['backup', 'download', 'json', 'export'],
        onSelect: () => handleExportBackup(),
      },
    ]

    return [...quickActions, ...tabEntries]
  }, [navItems, isUrdu, isDirty, dirtyCount])

  const [loggingOut, setLoggingOut] = useState(false)
  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await fetch('/api/admin/schedule/logout', { method: 'POST' })
    } catch {}
    try {
      await fetch('/api/admin-users/logout', { method: 'POST' })
    } catch {}
    try {
      await fetch('/api/appointments/staff/me', { method: 'DELETE' })
    } catch {}
    if (typeof window !== 'undefined') {
      sessionStorage.clear()
      window.location.href = '/raazi-operations/login'
    }
  }

  return (
    <div className="fixed inset-0 w-full h-screen max-h-screen overflow-hidden bg-[#06090F] text-slate-100 flex flex-col font-sans select-text z-50">
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TOP COMMAND BAR (Collision-Free Linear/Vercel-Tier Header)          */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <header className="h-14 sm:h-16 shrink-0 px-3 sm:px-5 bg-[#090E18]/95 backdrop-blur-xl border-b border-[#192338] flex items-center justify-between gap-3 z-40">
        {/* Left: Mobile Drawer Toggle + Brand Mark + Active Breadcrumb */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl border border-[#1E2B44] bg-[#0E1525] text-slate-300 hover:text-white shrink-0 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>

          <div className="w-8 h-8 rounded-xl bg-white p-1 border border-white/15 flex items-center justify-center shrink-0 shadow-sm">
            <img
              src="/media/branding/alkhidmat-raazi-hospital-logo.png"
              alt="Raazi Hospital"
              className="h-full w-full object-contain"
            />
          </div>

          <div className="min-w-0 flex items-center gap-2 overflow-hidden">
            <span className="text-sm font-black text-white tracking-tight whitespace-nowrap shrink-0">
              Visual CMS
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-600 hidden sm:block shrink-0" />
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0F1728] border border-[#1E2C47] text-[11px] font-bold text-sky-300 truncate max-w-[260px]">
              {activeNavMeta && <activeNavMeta.icon className="h-3.5 w-3.5 shrink-0 text-sky-400" />}
              <span className="truncate">{activeNavMeta?.label}</span>
            </span>

            {isLoadingLiveConfig && (
              <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30 whitespace-nowrap shrink-0">
                <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                <span>Syncing</span>
              </span>
            )}
            {isDirty && !isLoadingLiveConfig && (
              <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                <span>{dirtyCount > 0 ? `${dirtyCount} Unsaved` : 'Unsaved'}</span>
              </span>
            )}
          </div>
        </div>

        {/* Center: Cmd+K Quick Jump + Consoles Dropdown */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="hidden sm:inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-[#0D1423] hover:bg-[#131D32] border border-[#1E2B44] hover:border-sky-500/40 text-xs text-slate-400 hover:text-white transition-all cursor-pointer whitespace-nowrap"
            title="Quick Jump to any tab or action (Ctrl+K)"
          >
            <Search className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden md:inline">Quick Jump...</span>
            <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-[#070B13] border border-[#1E2B44] font-mono text-[10px] text-slate-400">
              Ctrl K
            </kbd>
          </button>

          {/* Compact Consoles Switcher Dropdown (Never crowds header on laptops) */}
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() => setConsolesMenuOpen((v) => !v)}
              className="h-9 px-3 rounded-xl bg-[#0D1423] hover:bg-[#131D32] border border-[#1E2B44] text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Layers className="h-3.5 w-3.5 text-sky-400" />
              <span>Consoles</span>
              <ChevronDown className={cn('h-3.5 w-3.5 text-slate-400 transition-transform', consolesMenuOpen && 'rotate-180')} />
            </button>
            {consolesMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setConsolesMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#0C1322] border border-[#223250] shadow-2xl p-1.5 z-50 space-y-0.5">
                  <Link href="/raazi-operations/schedule-manager" onClick={() => setConsolesMenuOpen(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-200 hover:bg-[#131F36] transition-colors">
                    <CalendarClock className="h-4 w-4 text-amber-400 shrink-0" />
                    <div><div className="font-bold">Doctor Schedule Manager</div><div className="text-[10px] text-slate-400">OPD days, timings & PDF roster</div></div>
                  </Link>
                  <Link href="/clinical-reception-portal" target="_blank" onClick={() => setConsolesMenuOpen(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-200 hover:bg-[#131F36] transition-colors">
                    <Stethoscope className="h-4 w-4 text-sky-400 shrink-0" />
                    <div><div className="font-bold">Reception & Queue Desk</div><div className="text-[10px] text-slate-400">Live tokens, check-in & PDFs</div></div>
                  </Link>
                  <Link href="/clinical-reception-portal?tab=walkin" target="_blank" onClick={() => setConsolesMenuOpen(false)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-200 hover:bg-[#131F36] transition-colors">
                    <Users className="h-4 w-4 text-emerald-400 shrink-0" />
                    <div><div className="font-bold">Staff Walk-In Booking</div><div className="text-[10px] text-slate-400">Unified queue desk booking</div></div>
                  </Link>
                  <button type="button" onClick={() => { setActiveTab('staff_security'); setConsolesMenuOpen(false) }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-200 hover:bg-[#131F36] transition-colors text-left cursor-pointer">
                    <ShieldCheck className="h-4 w-4 text-indigo-400 shrink-0" />
                    <div><div className="font-bold">Staff, Roles & Security (Tab 27)</div><div className="text-[10px] text-slate-400">Passwords & hierarchy matrix</div></div>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Language Toggle */}
          <div className="flex items-center bg-[#0D1423] p-0.5 rounded-xl border border-[#1E2B44] text-[11px] font-bold shrink-0">
            <button
              type="button"
              onClick={() => setPreviewLanguage('en')}
              className={cn(
                'px-2 py-1 rounded-lg transition-colors cursor-pointer',
                previewLanguage === 'en' ? 'bg-[#0B4F9E] text-white' : 'text-slate-400 hover:text-white'
              )}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setPreviewLanguage('ur')}
              className={cn(
                'px-2 py-1 rounded-lg transition-colors cursor-pointer font-urdu',
                previewLanguage === 'ur' ? 'bg-[#0B4F9E] text-white' : 'text-slate-400 hover:text-white'
              )}
            >
              اردو
            </button>
          </div>

          {/* Save All Changes */}
          <button
            type="button"
            onClick={() => handleSaveSection('Entire Website Configuration')}
            disabled={saving}
            className={cn(
              'h-9 px-3 sm:px-3.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
              isDirty
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/60 ring-1 ring-emerald-400/40'
                : 'bg-[#0B4F9E] hover:bg-sky-600 text-white'
            )}
            title="Save and synchronize all website settings"
          >
            {saving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{saving ? 'Saving...' : 'Save All'}</span>
          </button>

          {isDirty && (
            <button
              type="button"
              onClick={handleResetToDefaults}
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#1E2B44] bg-[#0D1423] hover:bg-[#162138] text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
              title="Reset to authoritative defaults"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}

          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex h-9 px-2.5 items-center gap-1 rounded-xl border border-[#1E2B44] bg-[#0D1423] hover:bg-[#162138] text-xs font-bold text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
            title="Open Live Public Website"
          >
            <span className="hidden xl:inline">Live Site</span>
            <ExternalLink className="h-3.5 w-3.5 text-sky-400" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="h-9 px-2.5 rounded-xl border border-rose-500/30 bg-rose-950/30 hover:bg-rose-900/50 text-xs font-bold text-rose-300 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            title="Log out of CMS & Staff Portal"
          >
            <LogOut className="h-3.5 w-3.5 text-rose-400" />
            <span className="hidden xl:inline">{loggingOut ? 'Exiting...' : 'Logout'}</span>
          </button>
        </div>
      </header>

      {/* Toast Notification Bar */}
      {toastMessage && (
        <div
          className={cn(
            'mx-4 sm:mx-6 my-2 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between shadow-xl transition-all shrink-0',
            toastType === 'success'
              ? 'bg-emerald-950/95 text-emerald-300 border border-emerald-700/80'
              : 'bg-rose-950/95 text-rose-300 border border-rose-700/80'
          )}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-xs opacity-70 hover:opacity-100 cursor-pointer ml-4 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* MAIN SHELL: GROUPED STATIONARY SIDEBAR + SCROLLING WORKSPACE        */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* Mobile Backdrop */}
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 lg:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        {/* LEFT SIDEBAR: Grouped, Pinned, Searchable, Zero-Overlap Rail */}
        <aside
          className={cn(
            'shrink-0 h-full flex flex-col bg-[#080C15] border-r border-[#172136] select-none transition-all duration-200',
            'fixed lg:static inset-y-0 left-0 z-40 lg:z-20',
            mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
            isSidebarCollapsed ? 'w-[72px] min-w-[72px] max-w-[72px]' : 'w-[288px] min-w-[288px] max-w-[288px]'
          )}
        >
          {/* Sidebar Header */}
          <div className="p-3 shrink-0 border-b border-[#162035] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              {!isSidebarCollapsed ? (
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-[0.14em] text-sky-400 truncate">
                    Site Architecture
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium truncate">
                    Al-Khidmat Raazi · {navItems.length} Studios
                  </div>
                </div>
              ) : (
                <span className="text-[10px] font-mono font-black text-sky-400 mx-auto">{navItems.length}</span>
              )}
              <div className="flex items-center gap-1 shrink-0">
                {!isSidebarCollapsed && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#0F1728] text-sky-300 border border-[#1E2C47]">
                    {navItems.length} TABS
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (mobileSidebarOpen) setMobileSidebarOpen(false)
                    else setIsSidebarCollapsed((v) => !v)
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#131D32] transition-colors cursor-pointer"
                  title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                >
                  {isSidebarCollapsed ? <PanelLeftOpen className="h-4 w-4 text-sky-400" /> : <PanelLeftClose className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {!isSidebarCollapsed && (
              <div className="relative flex items-center">
                <Search className="h-3.5 w-3.5 text-slate-500 absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  dir="ltr"
                  value={sidebarSearch}
                  onChange={(e) => setSidebarSearch(e.target.value)}
                  placeholder="Search tabs, passwords, booking..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#0D1422] border border-[#1D2A42] text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500/70 transition-colors"
                />
                {sidebarSearch && (
                  <button
                    type="button"
                    onClick={() => setSidebarSearch('')}
                    className="absolute right-2.5 text-slate-400 hover:text-white text-xs cursor-pointer"
                    aria-label="Clear filter"
                  >
                    ✕
                  </button>
                )}
              </div>
            )}

            {/* Pinned Quick Access (Tab 18 & Tab 27 are ALWAYS instantly reachable) */}
            {!isSidebarCollapsed && !sidebarSearch.trim() && (
              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => { setActiveTab('appointments'); setMobileSidebarOpen(false) }}
                  className={cn(
                    'px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-1.5',
                    activeTab === 'appointments'
                      ? 'bg-[#0B4F9E] border-sky-400/50 text-white shadow-sm'
                      : 'bg-[#0D1422] border-[#1D2A42] text-sky-300 hover:border-sky-500/40'
                  )}
                >
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  <span className="text-[10px] font-bold truncate">18. Booking</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setActiveTab('staff_security'); setMobileSidebarOpen(false) }}
                  className={cn(
                    'px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-1.5',
                    activeTab === 'staff_security'
                      ? 'bg-indigo-600 border-indigo-400/50 text-white shadow-sm'
                      : 'bg-[#0D1422] border-[#1D2A42] text-indigo-300 hover:border-indigo-500/40'
                  )}
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span className="text-[10px] font-bold truncate">27. Security</span>
                </button>
              </div>
            )}
          </div>

          {/* Middle: Grouped Navigation */}
          <nav className="p-2 space-y-3 overflow-y-auto min-h-0 flex-1">
            {isSidebarCollapsed ? (
              <div className="space-y-1">
                {filteredNavItems.map((item) => {
                  const Icon = item.icon
                  const isCurrent = activeTab === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id as StudioTab)}
                      className={cn(
                        'w-full py-2 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer',
                        isCurrent
                          ? 'bg-[#0B4F9E] text-white shadow-md shadow-[#0B4F9E]/30'
                          : 'text-slate-400 hover:text-white hover:bg-[#111A2C]'
                      )}
                      title={`${item.label} (${item.sectionsCount})`}
                    >
                      <Icon className={cn('h-4 w-4', isCurrent ? 'text-white' : item.id === 'staff_security' ? 'text-indigo-400' : 'text-sky-400')} />
                      <span className="text-[9px] font-mono opacity-75">{item.sectionsCount}</span>
                    </button>
                  )
                })}
              </div>
            ) : sidebarSearch.trim() ? (
              <div className="space-y-0.5">
                {filteredNavItems.length === 0 ? (
                  <div className="py-8 text-center text-[11px] text-slate-500">
                    No matching tabs for &quot;{sidebarSearch}&quot;.
                  </div>
                ) : (
                  filteredNavItems.map((item) => {
                    const Icon = item.icon
                    const isCurrent = activeTab === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => { setActiveTab(item.id as StudioTab); setMobileSidebarOpen(false) }}
                        className={cn(
                          'w-full px-3 py-2 rounded-xl text-left text-xs font-semibold transition-all flex items-center justify-between gap-2 cursor-pointer border-l-2',
                          isCurrent
                            ? 'bg-[#0B4F9E]/25 border-sky-400 text-white'
                            : 'border-transparent text-slate-300 hover:text-white hover:bg-[#111A2C]'
                        )}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <Icon className={cn('h-4 w-4 shrink-0', isCurrent ? 'text-sky-300' : item.id === 'staff_security' ? 'text-indigo-400' : 'text-slate-400')} />
                          <span className="truncate">{isUrdu ? item.urLabel : item.label}</span>
                        </div>
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-[#0E1626] text-slate-400 border border-[#1B2842] shrink-0">
                          {item.sectionsCount}
                        </span>
                      </button>
                    )
                  })
                )}
              </div>
            ) : (
              navGroups.map((grp) => {
                const isCollapsed = Boolean(collapsedGroups[grp.id])
                const groupItems = grp.ids
                  .map((id) => navItems.find((n) => n.id === id))
                  .filter((n): n is (typeof navItems)[number] => Boolean(n))
                return (
                  <div key={grp.id} className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => setCollapsedGroups((prev) => ({ ...prev, [grp.id]: !prev[grp.id] }))}
                      className="w-full px-2.5 py-1 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-500 hover:text-slate-300 cursor-pointer"
                    >
                      <span>{grp.label}</span>
                      <ChevronDown className={cn('h-3 w-3 transition-transform', isCollapsed && '-rotate-90')} />
                    </button>
                    {!isCollapsed && (
                      <div className="space-y-0.5">
                        {groupItems.map((item) => {
                          const Icon = item.icon
                          const isCurrent = activeTab === item.id
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => { setActiveTab(item.id as StudioTab); setMobileSidebarOpen(false) }}
                              className={cn(
                                'w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold transition-all flex items-center justify-between gap-2 cursor-pointer border-l-2',
                                isCurrent
                                  ? 'bg-[#0B4F9E]/25 border-sky-400 text-white shadow-xs'
                                  : 'border-transparent text-slate-300 hover:text-white hover:bg-[#10192B]'
                              )}
                            >
                              <div className="flex items-center gap-2.5 truncate">
                                <Icon
                                  className={cn(
                                    'h-3.5 w-3.5 shrink-0',
                                    isCurrent
                                      ? 'text-sky-300'
                                      : item.id === 'staff_security'
                                      ? 'text-indigo-400'
                                      : item.id === 'appointments'
                                      ? 'text-sky-400'
                                      : 'text-slate-500'
                                  )}
                                />
                                <span className="truncate">{isUrdu ? item.urLabel : item.label}</span>
                              </div>
                              <span
                                className={cn(
                                  'px-1.5 py-0.5 rounded-md text-[10px] font-mono shrink-0 tabular-nums',
                                  isCurrent
                                    ? 'bg-sky-500/20 text-sky-200 font-bold'
                                    : 'bg-[#0C1321] text-slate-500 border border-[#17233B]'
                                )}
                              >
                                {item.sectionsCount}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </nav>

          {/* Bottom: Stationary Public Pages Accordion & Backup Controls */}
          <div className="p-3 shrink-0 border-t border-[#162035] bg-[#060A12] space-y-2">
            {/* Collapsible: All 24 Public Pages Directory */}
            <div>
              <button
                type="button"
                onClick={() => setShowPagesDirectory(!showPagesDirectory)}
                className="w-full flex items-center justify-between text-[11px] font-bold text-slate-400 hover:text-white py-1 cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <Compass className="h-3.5 w-3.5 text-sky-400" />
                  <span className="uppercase tracking-wider text-[10px] font-extrabold">
                    ALL PUBLIC PAGES ({ALL_PUBLIC_PAGES.length})
                  </span>
                </div>
                <ChevronDown
                  className={cn('h-3.5 w-3.5 text-slate-400 transition-transform', !showPagesDirectory && '-rotate-90')}
                />
              </button>

              {showPagesDirectory && (
                <div className="space-y-1 max-h-44 overflow-y-auto pr-1 mt-1 pt-1 border-t border-[#15233c]/60">
                  {ALL_PUBLIC_PAGES.map((page) => (
                    <Link
                      key={page.path}
                      href={page.path}
                      target="_blank"
                      className="flex items-center justify-between px-2 py-1 rounded-lg text-[10px] text-slate-400 hover:text-white hover:bg-[#0f182a] transition-colors group"
                    >
                      <span className="truncate max-w-[150px]">{page.label}</span>
                      <span className="font-mono text-slate-600 group-hover:text-sky-400 shrink-0">
                        {page.path}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Backup Export / Import Controls */}
            {!isSidebarCollapsed && (
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#15233c]/60">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="px-2 py-1.5 rounded-lg bg-[#0f182a] hover:bg-[#17253f] border border-[#1b2b48] text-[10px] font-bold text-slate-300 flex items-center justify-center gap-1 cursor-pointer"
                  title="Export entire configuration to JSON"
                >
                  <Download className="h-3 w-3 text-sky-400" />
                  <span>Export JSON</span>
                </button>
                <label className="px-2 py-1.5 rounded-lg bg-[#0f182a] hover:bg-[#17253f] border border-[#1b2b48] text-[10px] font-bold text-slate-300 flex items-center justify-center gap-1 cursor-pointer">
                  <Upload className="h-3 w-3 text-emerald-400" />
                  <span>Import JSON</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleImportBackup}
                    className="hidden"
                  />
                </label>
              </div>
            )}

            {/* Permanent Station Status */}
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-[#15233c]/60">
              <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Stationary Left Rail</span>
              </div>
              <span className="font-mono text-slate-500">v2026.10</span>
            </div>
          </div>
        </aside>

        {/* ───────────────────────────────────────────────────────────────── */}
        {/* RIGHT MAIN WORKSPACE: INDEPENDENTLY SCROLLABLE                     */}
        {/* ───────────────────────────────────────────────────────────────── */}
        <main className="flex-1 h-full min-h-0 overflow-y-auto bg-[#050811] p-6 lg:p-8 min-w-0">
          {/* VIEW MODE: COMPREHENSIVE FORM EDITOR */}
              {/* ═══════════════════════════════════════════════════════════ */}
              {/* TAB 1: HOME PAGE (12 SECTIONS MIRROR)                       */}
              {/* ═══════════════════════════════════════════════════════════ */}
              {activeTab === 'home' && (
                <div className="w-full max-w-[1550px] space-y-8 pb-16">
                  {/* Tab Header */}
                  <div className="flex items-center justify-between border-b border-[#1b2b48] pb-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <Home className="h-5 w-5 text-sky-400" />
                        <span>Home Page (Exact Section-by-Section Mirror)</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Layout and sections strictly match the live public homepage (<code>src/app/[locale]/page.tsx</code>) in exact chronological order.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveSection('Home Page')}
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-[#093e7d] text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      <span>Save Home Page</span>
                    </button>
                  </div>

                  {/* Section Jump Quick Bar (Exact Section-by-Section Mirror of live src/app/[locale]/page.tsx) */}
                  <div className="p-3 rounded-xl bg-[#0c1424] border border-[#1b2b48] flex items-center gap-1.5 flex-wrap text-[11px] font-bold text-slate-400">
                    <span className="text-sky-400 shrink-0">Section Jump:</span>
                    <a href="#sec-banner" className="hover:text-white px-2 py-0.5 rounded bg-[#131d31]">1. Banner</a>
                    <a href="#sec-header" className="hover:text-white px-2 py-0.5 rounded bg-[#131d31]">2. Header/Navbar</a>
                    <a href="#sec-hero" className="hover:text-white px-2 py-0.5 rounded bg-[#131d31]">3. Hero Mission/Vision</a>
                    <a href="#sec-search" className="hover:text-white px-2 py-0.5 rounded bg-[#131d31]">4. Doctor Search Bar</a>
                    <a href="#sec-carousel" className="hover:text-white px-2 py-0.5 rounded bg-[#131d31]">5. Media Carousel & Video</a>
                    <a href="#sec-consultants" className="hover:text-white px-2 py-0.5 rounded bg-[#131d31]">6. Featured Consultants</a>
                    <a href="#sec-impact" className="hover:text-white px-2 py-0.5 rounded bg-[#131d31]">7. 20Y Impact Metrics</a>
                    <a href="#sec-doorstep" className="hover:text-white px-2 py-0.5 rounded bg-[#131d31]">8. Doorstep Care</a>
                    <a href="#sec-footer" className="hover:text-white px-2 py-0.5 rounded bg-[#131d31]">9. Footer</a>
                  </div>

                  {/* SECTION 1: TOP ANNOUNCEMENT BANNER */}
                  <div id="sec-banner" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                          1
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                          Top Announcement Banner (Header Ticker)
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bannerActive}
                            onChange={(e) => {
                              setBannerActive(e.target.checked)
                              saveToLocalStorage()
                            }}
                            className="rounded accent-[#0284c7]"
                          />
                          <span>Active on Public Website</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => handleSaveSection('Announcement Banner')}
                          className="px-2.5 py-1 rounded-lg bg-[#131d31] hover:bg-[#1b2b48] border border-[#21355a] text-sky-400 hover:text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Save className="h-3 w-3" />
                          <span>Save Banner</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Banner Type</label>
                        <select
                          value={bannerType}
                          onChange={(e: any) => {
                            setBannerType(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white"
                        >
                          <option value="info">Info (Hospital Blue)</option>
                          <option value="warning">Warning / Camp (Amber)</option>
                          <option value="success">Success / Urgent (Emerald)</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Target Action Link</label>
                        <input
                          type="text"
                          value={bannerLink}
                          onChange={(e) => {
                            setBannerLink(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-sky-400"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Banner Text (English)</label>
                        <input
                          type="text"
                          value={bannerTextEn}
                          onChange={(e) => {
                            setBannerTextEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-semibold text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">بینر متن (اردو)</label>
                        <input
                          type="text"
                          dir="rtl"
                          value={bannerTextUr}
                          onChange={(e) => {
                            setBannerTextUr(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-semibold text-white font-urdu"
                        />
                      </div>
                    </div>
                  </div>

                  {/* SECTION 2: GLOBAL NAVBAR & HEADER ARCHITECTURE */}
                  <div id="sec-header" className="p-5 rounded-2xl bg-[#090F1C] border border-[#152033] space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                          2
                        </span>
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-sky-400 block">
                            Global Navigation Bar & Comprehensive Site Menus Architecture
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Configure all desktop header items, 16 specialties mega menu, clinical dropdowns, and mobile drawers.
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveSection('Navigation & Menu Architecture')}
                        disabled={saving}
                        className="px-3 py-1.5 rounded-lg bg-[#0B4F9E] hover:bg-[#093e7d] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>Save Navigation Changes</span>
                      </button>
                    </div>

                    {/* ═══════════════════════════════════════════════════════════ */}
                    {/* LIVE WEBSITE NAVBAR VISUAL MIRROR BAR                      */}
                    {/* ═══════════════════════════════════════════════════════════ */}
                    <div className="p-4 rounded-2xl bg-[#060A14] border border-[#17253f] space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <Eye className="h-4 w-4 text-sky-400" />
                          <span className="text-xs font-bold text-white uppercase tracking-wider">
                            Live Website Navigation Visual Mirror (Active Site Parity)
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            Verified Parity
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setNavPrimaryItems([
                                { key: 'home', labelEn: 'Home', labelUr: 'مرکز', href: '/', badge: '', enabled: true },
                                { key: 'doctors', labelEn: 'Consultants', labelUr: 'کنسلٹنٹس', href: '/doctors', badge: '', enabled: true },
                                { key: 'services', labelEn: 'Services', labelUr: 'طبی خدمات', href: '/services', badge: '', enabled: true },
                                { key: 'portal', labelEn: 'Patient Portal', labelUr: 'مریض پورٹل', href: '/portal', badge: '', enabled: true },
                                { key: 'homeservices', labelEn: 'Home Services', labelUr: 'گھریلو سہولیات', href: '/e-services', badge: '', enabled: true },
                                { key: 'career', labelEn: 'Careers', labelUr: 'کیریئرز', href: '/career', badge: 'Active', enabled: true },
                                { key: 'appointments', labelEn: 'Book Appointment', labelUr: 'اپوائنٹمنٹ بک کریں', href: '/appointments', badge: 'Quick', enabled: true },
                                { key: 'emergency', labelEn: '24/7 Emergency', labelUr: 'ایمرجنسی ۲۴/۷', href: '/emergency', badge: '24/7', enabled: true },
                                { key: 'lab_reports', labelEn: 'Online Lab Reports', labelUr: 'آن لائن لیب رپورٹ', href: 'http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx', badge: 'HMIS', enabled: true },
                                { key: 'donate', labelEn: 'Donate / Zakat', labelUr: 'عطیات و زکوٰۃ', href: '/donate', badge: '', enabled: true },
                              ])
                              saveToLocalStorage()
                              setToastType('success')
                              setToastMessage('✅ Synchronized header navigation items to exact live website layout!')
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#0F1B2E] border border-[#21355a] text-[11px] font-semibold text-sky-300 hover:text-white hover:bg-[#162742] transition-colors cursor-pointer"
                          >
                            Sync from Live Header
                          </button>
                          <Link
                            href="/"
                            target="_blank"
                            className="px-2.5 py-1 rounded-lg bg-[#0B4F9E]/20 border border-[#0B4F9E]/40 text-[11px] font-semibold text-sky-300 hover:text-white flex items-center gap-1 transition-colors"
                          >
                            <span>View Live Header</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>

                      {/* Header Visual Rendering */}
                      <div className="rounded-xl overflow-hidden border border-slate-700/60 shadow-lg bg-[#0B0C10] text-white">
                        {/* Top Announcement Bar */}
                        <div className="bg-[#052E5C] text-white text-[11px] py-1.5 px-3 flex items-center justify-between border-b border-white/10 overflow-x-auto gap-3">
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="flex items-center gap-1 text-rose-300 font-semibold">
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-400 animate-pulse" />
                              {topBarEmergencyBadgeEn || 'Emergency — 24/7'}
                            </span>
                            <span className="text-white/30">|</span>
                            <span className="text-sky-200">Diagnostic — 24/7</span>
                            <span className="text-white/30">|</span>
                            <span className="text-emerald-200">Pharmacy — 24/7</span>
                          </div>
                          <div className="flex items-center gap-3 shrink-0 font-mono text-[11px]">
                            <span className="text-rose-300 font-bold flex items-center gap-1">
                              <Phone className="h-2.5 w-2.5" />
                              {topBarPhone || '051-111-122-333'}
                            </span>
                            <span className="text-white/30">|</span>
                            <span className="text-emerald-300 font-semibold">WA: 0300-5551943</span>
                            <span className="text-white/30">|</span>
                            <span className="text-white/80">English / اردو</span>
                          </div>
                        </div>

                        {/* Main Navbar Row Mirror */}
                        <div className="px-4 py-3 bg-[#0E1626] flex items-center justify-between gap-3 overflow-x-auto">
                          {/* Logo & Brand */}
                          <div className="flex items-center gap-2.5 shrink-0">
                            <div className="h-9 w-9 rounded-xl bg-white p-1 border border-neutral-200 flex items-center justify-center shrink-0">
                              <img
                                src="/media/branding/alkhidmat-raazi-hospital-logo.png"
                                alt="Raazi Logo"
                                className="h-full w-full object-contain"
                              />
                            </div>
                            <div>
                              <span className="text-xs font-black text-white block leading-tight">Al-Khidmat Raazi Hospital</span>
                              <span className="text-[10px] text-sky-400 font-semibold">Rawalpindi · Not-for-Profit</span>
                            </div>
                          </div>

                          {/* Navigation Buttons Row — Dynamically Reactive to navPrimaryItems */}
                          <div className="flex items-center gap-1 shrink-0 text-xs font-bold overflow-x-auto">
                            {navPrimaryItems.filter((it) => it.enabled !== false).map((it, idx) => {
                              const isCareer = it.key === 'career' || it.href === '/career'
                              const isHome = it.key === 'home' || it.href === '/'
                              return (
                                <span
                                  key={it.key || idx}
                                  className={cn(
                                    'px-2.5 py-1.5 rounded-xl flex items-center gap-1 transition-all whitespace-nowrap',
                                    isHome
                                      ? 'bg-blue-500/20 text-sky-300 border border-sky-500/40'
                                      : isCareer
                                      ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/50 shadow-xs'
                                      : 'text-slate-300 hover:text-white'
                                  )}
                                >
                                  {isCareer && <Briefcase className="h-3.5 w-3.5 text-emerald-400" />}
                                  <span>{it.labelEn}</span>
                                  {it.badge && (
                                    <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono">
                                      {it.badge}
                                    </span>
                                  )}
                                  {['doctors', 'services', 'homeservices'].includes(it.key) && (
                                    <ChevronDown className="h-3 w-3 text-slate-400" />
                                  )}
                                  {isCareer && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />}
                                </span>
                              )
                            })}
                          </div>

                          {/* Header Action Buttons */}
                          <div className="flex items-center gap-2 shrink-0 text-xs">
                            <span className="p-2 rounded-xl bg-slate-800/80 text-slate-300">
                              <Search className="h-3.5 w-3.5" />
                            </span>
                            <span className="px-3 py-1.5 rounded-xl bg-sky-950/70 text-sky-300 border border-sky-600/40 font-bold flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-sky-400" />
                              <span>Appointment</span>
                            </span>
                            <span className="px-3 py-1.5 rounded-xl bg-[#0B4F9E] text-white font-bold">
                              Lab Reports
                            </span>
                            <span className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold flex items-center gap-1.5">
                              <Phone className="h-3.5 w-3.5" />
                              <span>Emergency</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Sub-menu navigation pills */}
                    <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#060A14] border border-[#17243B] overflow-x-auto text-xs">
                      {[
                        { id: 'primary', label: `Primary Header Nav (${navPrimaryItems.length})` },
                        { id: 'specialties', label: `16 Specialties Mega Menu (${specialtiesNavList.length})` },
                        { id: 'clinical', label: `Core Services Dropdown (${clinicalServicesDropdown.length})` },
                        { id: 'homeservices', label: `Home Services (${homeServicesDropdown.length})` },
                        { id: 'portal', label: `Portal & Guide Menu (${patientPortalNavItems.length})` },
                        { id: 'drawer', label: `Hospital Overview Drawer (${hospitalOverviewNavItems.length})` },
                        { id: 'bottom', label: `Mobile Bottom Bar (${mobileBottomNavItems.length})` },
                      ].map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => setNavActiveSubTab(sub.id as any)}
                          className={cn(
                            'px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer text-xs',
                            navActiveSubTab === sub.id
                              ? 'bg-[#0B4F9E] text-white shadow-xs font-bold'
                              : 'text-slate-400 hover:text-white hover:bg-[#0E1729]'
                          )}
                        >
                          {sub.label}
                        </button>
                      ))}
                    </div>

                    {/* TOP BAR HELPLINES & BADGES */}
                    <div className="p-4 rounded-xl bg-[#060A14] border border-[#17243B] space-y-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                        Top Bar Urgent Indicators & Contact Line
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Emergency Helpline Phone</label>
                          <input
                            type="text"
                            value={topBarPhone}
                            onChange={(e) => {
                              setTopBarPhone(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-1.5 rounded-lg bg-[#090F1C] border border-[#17243B] text-xs font-mono font-bold text-rose-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Emergency Badge (EN & UR)</label>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={topBarEmergencyBadgeEn}
                              onChange={(e) => {
                                setTopBarEmergencyBadgeEn(e.target.value)
                                saveToLocalStorage()
                              }}
                              placeholder="English"
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#090F1C] border border-[#17243B] text-xs text-white"
                            />
                            <input
                              type="text"
                              value={topBarEmergencyBadgeUr}
                              onChange={(e) => {
                                setTopBarEmergencyBadgeUr(e.target.value)
                                saveToLocalStorage()
                              }}
                              placeholder="اردو"
                              dir="rtl"
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#090F1C] border border-[#17243B] text-xs text-white font-urdu"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Shariah Zakat Badge (EN & UR)</label>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={topBarZakatBadgeEn}
                              onChange={(e) => {
                                setTopBarZakatBadgeEn(e.target.value)
                                saveToLocalStorage()
                              }}
                              placeholder="English"
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#090F1C] border border-[#17243B] text-xs text-white"
                            />
                            <input
                              type="text"
                              value={topBarZakatBadgeUr}
                              onChange={(e) => {
                                setTopBarZakatBadgeUr(e.target.value)
                                saveToLocalStorage()
                              }}
                              placeholder="اردو"
                              dir="rtl"
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#090F1C] border border-[#17243B] text-xs text-white font-urdu"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* SUB-TAB 1: PRIMARY HEADER NAVIGATION ITEMS */}
                    {navActiveSubTab === 'primary' && (
                      <div className="p-4 rounded-xl bg-[#060A14] border border-[#17243B] space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white flex items-center gap-2">
                            <LayoutTemplate className="h-4 w-4 text-sky-400" />
                            <span>Primary Header Navigation Bar Items ({navPrimaryItems.length})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const newKey = `nav_${Date.now()}`
                              setNavPrimaryItems([
                                ...navPrimaryItems,
                                { key: newKey, labelEn: 'New Link', labelUr: 'نیا لنک', href: '/new', badge: '', enabled: true }
                              ])
                              saveToLocalStorage()
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#0B4F9E]/20 text-sky-300 hover:bg-[#0B4F9E]/40 border border-[#0B4F9E]/40 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            <span>Add Nav Item</span>
                          </button>
                        </div>

                        <div className="space-y-2">
                          {navPrimaryItems.map((item, idx) => (
                            <div key={item.key || idx} className="p-3 rounded-lg bg-[#090F1C] border border-[#16233B] flex items-center gap-2 flex-wrap sm:flex-nowrap">
                              <span className="w-5 text-center text-xs font-mono text-slate-500 font-bold shrink-0">{idx + 1}</span>
                              <input
                                type="text"
                                value={item.labelEn}
                                onChange={(e) => {
                                  setNavPrimaryItems(prev => prev.map((it, i) => i === idx ? { ...it, labelEn: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="English Label"
                                className="flex-1 min-w-[110px] px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs text-white font-medium"
                              />
                              <input
                                type="text"
                                value={item.labelUr}
                                onChange={(e) => {
                                  setNavPrimaryItems(prev => prev.map((it, i) => i === idx ? { ...it, labelUr: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="اردو نام"
                                dir="rtl"
                                className="flex-1 min-w-[110px] px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs text-white font-urdu"
                              />
                              <input
                                type="text"
                                value={item.href}
                                onChange={(e) => {
                                  setNavPrimaryItems(prev => prev.map((it, i) => i === idx ? { ...it, href: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="URL (/services)"
                                className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs font-mono text-sky-300"
                              />
                              <input
                                type="text"
                                value={item.badge || ''}
                                onChange={(e) => {
                                  setNavPrimaryItems(prev => prev.map((it, i) => i === idx ? { ...it, badge: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="Badge"
                                className="w-20 px-2 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs text-amber-300 shrink-0"
                              />
                              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer shrink-0">
                                <input
                                  type="checkbox"
                                  checked={item.enabled !== false}
                                  onChange={(e) => {
                                    setNavPrimaryItems(prev => prev.map((it, i) => i === idx ? { ...it, enabled: e.target.checked } : it))
                                    saveToLocalStorage()
                                  }}
                                  className="rounded accent-[#0284c7]"
                                />
                                <span>Active</span>
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = navPrimaryItems.filter((_, i) => i !== idx)
                                  setNavPrimaryItems(updated)
                                  saveToLocalStorage()
                                }}
                                className="p-1 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer shrink-0"
                                title="Remove Nav Item"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* SUB-TAB 2: 16 SPECIALTIES MEGA MENU */}
                    {navActiveSubTab === 'specialties' && (
                      <div className="p-4 rounded-xl bg-[#060A14] border border-[#17243B] space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-white flex items-center gap-2">
                              <Stethoscope className="h-4 w-4 text-sky-400" />
                              <span>16 Clinical Specialties Mega Menu ({specialtiesNavList.length})</span>
                            </span>
                            <span className="text-[11px] text-slate-400">
                              Appears under the Consultants dropdown on desktop and mobile drawer.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSpecialtiesNavList([
                                ...specialtiesNavList,
                                { slug: `Specialty_${Date.now()}`, labelEn: 'New Specialty', labelUr: 'نیا شعبہ', enabled: true }
                              ])
                              saveToLocalStorage()
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#0B4F9E]/20 text-sky-300 hover:bg-[#0B4F9E]/40 border border-[#0B4F9E]/40 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            <span>Add Specialty</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {specialtiesNavList.map((spec, idx) => (
                            <div key={spec.slug || idx} className="p-2.5 rounded-lg bg-[#090F1C] border border-[#16233B] flex items-center gap-2">
                              <span className="w-5 text-center text-[10px] font-mono text-slate-500 font-bold shrink-0">{idx + 1}</span>
                              <input
                                type="text"
                                value={spec.labelEn}
                                onChange={(e) => {
                                  setSpecialtiesNavList(prev => prev.map((it, i) => i === idx ? { ...it, labelEn: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="English Name"
                                className="flex-1 min-w-[90px] px-2 py-1 rounded bg-[#060A14] border border-[#17243B] text-xs text-white font-medium"
                              />
                              <input
                                type="text"
                                value={spec.labelUr}
                                onChange={(e) => {
                                  setSpecialtiesNavList(prev => prev.map((it, i) => i === idx ? { ...it, labelUr: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="اردو نام"
                                dir="rtl"
                                className="flex-1 min-w-[90px] px-2 py-1 rounded bg-[#060A14] border border-[#17243B] text-xs text-white font-urdu"
                              />
                              <input
                                type="text"
                                value={spec.slug}
                                onChange={(e) => {
                                  setSpecialtiesNavList(prev => prev.map((it, i) => i === idx ? { ...it, slug: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="Slug"
                                className="w-24 px-2 py-1 rounded bg-[#060A14] border border-[#17243B] text-[11px] font-mono text-sky-300"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = specialtiesNavList.filter((_, i) => i !== idx)
                                  setSpecialtiesNavList(updated)
                                  saveToLocalStorage()
                                }}
                                className="p-1 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer shrink-0"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* SUB-TAB 3: CORE CLINICAL SERVICES DROPDOWN */}
                    {navActiveSubTab === 'clinical' && (
                      <div className="p-4 rounded-xl bg-[#060A14] border border-[#17243B] space-y-3">
                        <span className="text-xs font-bold text-white flex items-center gap-2">
                          <Activity className="h-4 w-4 text-emerald-400" />
                          <span>4 Core Clinical Services Dropdown ({clinicalServicesDropdown.length})</span>
                        </span>
                        <div className="space-y-3">
                          {clinicalServicesDropdown.map((item, idx) => (
                            <div key={idx} className="p-3 rounded-lg bg-[#090F1C] border border-[#16233B] space-y-2">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <input
                                  type="text"
                                  value={item.labelEn}
                                  onChange={(e) => {
                                    setClinicalServicesDropdown(prev => prev.map((it, i) => i === idx ? { ...it, labelEn: e.target.value } : it))
                                    saveToLocalStorage()
                                  }}
                                  placeholder="Service Title (EN)"
                                  className="px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs text-white font-bold"
                                />
                                <input
                                  type="text"
                                  value={item.labelUr}
                                  onChange={(e) => {
                                    setClinicalServicesDropdown(prev => prev.map((it, i) => i === idx ? { ...it, labelUr: e.target.value } : it))
                                    saveToLocalStorage()
                                  }}
                                  placeholder="اردو نام"
                                  dir="rtl"
                                  className="px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs text-white font-urdu"
                                />
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={item.href}
                                    onChange={(e) => {
                                      setClinicalServicesDropdown(prev => prev.map((it, i) => i === idx ? { ...it, href: e.target.value } : it))
                                      saveToLocalStorage()
                                    }}
                                    placeholder="Href (/emergency)"
                                    className="flex-1 px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs font-mono text-sky-300"
                                  />
                                  <input
                                    type="text"
                                    value={item.badge || ''}
                                    onChange={(e) => {
                                      setClinicalServicesDropdown(prev => prev.map((it, i) => i === idx ? { ...it, badge: e.target.value } : it))
                                      saveToLocalStorage()
                                    }}
                                    placeholder="Badge"
                                    className="w-16 px-2 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs text-amber-300 font-bold text-center"
                                  />
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  value={item.descEn || ''}
                                  onChange={(e) => {
                                    setClinicalServicesDropdown(prev => prev.map((it, i) => i === idx ? { ...it, descEn: e.target.value } : it))
                                    saveToLocalStorage()
                                  }}
                                  placeholder="Short English Description"
                                  className="px-2.5 py-1 rounded-md bg-[#060A14] border border-[#17243B] text-[11px] text-slate-300"
                                />
                                <input
                                  type="text"
                                  value={item.descUr || ''}
                                  onChange={(e) => {
                                    setClinicalServicesDropdown(prev => prev.map((it, i) => i === idx ? { ...it, descUr: e.target.value } : it))
                                    saveToLocalStorage()
                                  }}
                                  placeholder="اردو مختصر تفصیل"
                                  dir="rtl"
                                  className="px-2.5 py-1 rounded-md bg-[#060A14] border border-[#17243B] text-[11px] text-slate-300 font-urdu"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* SUB-TAB 4: HOME SERVICES DROPDOWN */}
                    {navActiveSubTab === 'homeservices' && (
                      <div className="p-4 rounded-xl bg-[#060A14] border border-[#17243B] space-y-3">
                        <span className="text-xs font-bold text-white flex items-center gap-2">
                          <Clock className="h-4 w-4 text-sky-400" />
                          <span>Home Sampling, Medicine Delivery & Diagnostics Helpline ({homeServicesDropdown.length})</span>
                        </span>
                        <div className="space-y-2">
                          {homeServicesDropdown.map((item, idx) => (
                            <div key={idx} className="p-3 rounded-lg bg-[#090F1C] border border-[#16233B] grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <input
                                type="text"
                                value={item.labelEn}
                                onChange={(e) => {
                                  setHomeServicesDropdown(prev => prev.map((it, i) => i === idx ? { ...it, labelEn: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="Service Label"
                                className="px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs text-white font-bold"
                              />
                              <input
                                type="text"
                                value={item.subtextEn || ''}
                                onChange={(e) => {
                                  setHomeServicesDropdown(prev => prev.map((it, i) => i === idx ? { ...it, subtextEn: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="Contact info / WhatsApp"
                                className="px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs text-emerald-300 font-mono"
                              />
                              <input
                                type="text"
                                value={item.href}
                                onChange={(e) => {
                                  setHomeServicesDropdown(prev => prev.map((it, i) => i === idx ? { ...it, href: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="Target Link (https://wa.me/...)"
                                className="px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs font-mono text-sky-300"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* SUB-TAB 5: PATIENT PORTAL & GUIDE MENU */}
                    {navActiveSubTab === 'portal' && (
                      <div className="p-4 rounded-xl bg-[#060A14] border border-[#17243B] space-y-3">
                        <span className="text-xs font-bold text-white flex items-center gap-2">
                          <HeartHandshake className="h-4 w-4 text-sky-400" />
                          <span>Patient Portal & Guide Subpages ({patientPortalNavItems.length})</span>
                        </span>
                        <div className="space-y-2">
                          {patientPortalNavItems.map((item, idx) => (
                            <div key={idx} className="p-2.5 rounded-lg bg-[#090F1C] border border-[#16233B] flex items-center gap-2">
                              <span className="w-5 text-center text-xs font-mono text-slate-500 font-bold shrink-0">{idx + 1}</span>
                              <input
                                type="text"
                                value={item.labelEn}
                                onChange={(e) => {
                                  setPatientPortalNavItems(prev => prev.map((it, i) => i === idx ? { ...it, labelEn: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="English Label"
                                className="flex-1 px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs text-white"
                              />
                              <input
                                type="text"
                                value={item.labelUr}
                                onChange={(e) => {
                                  setPatientPortalNavItems(prev => prev.map((it, i) => i === idx ? { ...it, labelUr: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="اردو نام"
                                dir="rtl"
                                className="flex-1 px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs text-white font-urdu"
                              />
                              <input
                                type="text"
                                value={item.href}
                                onChange={(e) => {
                                  setPatientPortalNavItems(prev => prev.map((it, i) => i === idx ? { ...it, href: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="URL"
                                className="flex-1 px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs font-mono text-sky-300"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* SUB-TAB 6: HOSPITAL OVERVIEW & SIDEBAR DRAWER LINKS */}
                    {navActiveSubTab === 'drawer' && (
                      <div className="p-4 rounded-xl bg-[#060A14] border border-[#17243B] space-y-3">
                        <span className="text-xs font-bold text-white flex items-center gap-2">
                          <Building className="h-4 w-4 text-amber-400" />
                          <span>Hospital Overview & Sidebar Drawer Links ({hospitalOverviewNavItems.length})</span>
                        </span>
                        <div className="space-y-2">
                          {hospitalOverviewNavItems.map((item, idx) => (
                            <div key={idx} className="p-2.5 rounded-lg bg-[#090F1C] border border-[#16233B] flex items-center gap-2">
                              <span className="w-5 text-center text-xs font-mono text-slate-500 font-bold shrink-0">{idx + 1}</span>
                              <input
                                type="text"
                                value={item.labelEn}
                                onChange={(e) => {
                                  setHospitalOverviewNavItems(prev => prev.map((it, i) => i === idx ? { ...it, labelEn: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="English Label"
                                className="flex-1 px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs text-white"
                              />
                              <input
                                type="text"
                                value={item.labelUr}
                                onChange={(e) => {
                                  setHospitalOverviewNavItems(prev => prev.map((it, i) => i === idx ? { ...it, labelUr: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="اردو نام"
                                dir="rtl"
                                className="flex-1 px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs text-white font-urdu"
                              />
                              <input
                                type="text"
                                value={item.href}
                                onChange={(e) => {
                                  setHospitalOverviewNavItems(prev => prev.map((it, i) => i === idx ? { ...it, href: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="URL"
                                className="flex-1 px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs font-mono text-sky-300"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* SUB-TAB 7: MOBILE BOTTOM NAVIGATION BAR */}
                    {navActiveSubTab === 'bottom' && (
                      <div className="p-4 rounded-xl bg-[#060A14] border border-[#17243B] space-y-3">
                        <span className="text-xs font-bold text-white flex items-center gap-2">
                          <Smartphone className="h-4 w-4 text-purple-400" />
                          <span>Mobile Bottom Navigation Bar ({mobileBottomNavItems.length} items on phones/tablets)</span>
                        </span>
                        <div className="space-y-2">
                          {mobileBottomNavItems.map((item, idx) => (
                            <div key={item.id || idx} className="p-2.5 rounded-lg bg-[#090F1C] border border-[#16233B] flex items-center gap-2">
                              <span className="w-5 text-center text-xs font-mono text-slate-500 font-bold shrink-0">{idx + 1}</span>
                              <input
                                type="text"
                                value={item.labelEn}
                                onChange={(e) => {
                                  setMobileBottomNavItems(prev => prev.map((it, i) => i === idx ? { ...it, labelEn: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="English Label"
                                className="flex-1 px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs text-white"
                              />
                              <input
                                type="text"
                                value={item.labelUr}
                                onChange={(e) => {
                                  setMobileBottomNavItems(prev => prev.map((it, i) => i === idx ? { ...it, labelUr: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="اردو نام"
                                dir="rtl"
                                className="flex-1 px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs text-white font-urdu"
                              />
                              <input
                                type="text"
                                value={item.href}
                                onChange={(e) => {
                                  setMobileBottomNavItems(prev => prev.map((it, i) => i === idx ? { ...it, href: e.target.value } : it))
                                  saveToLocalStorage()
                                }}
                                placeholder="Target Route (/)"
                                className="flex-1 px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#17243B] text-xs font-mono text-sky-300"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* SECTION 3: HERO SECTION (Mission & Vision) */}
                  <div id="sec-hero" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                          3
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                          Hero Section: Mission & Vision Statements
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveSection('Hero Section')}
                        className="px-2.5 py-1 rounded-lg bg-[#131d31] hover:bg-[#1b2b48] border border-[#21355a] text-sky-400 hover:text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Save className="h-3 w-3" />
                        <span>Save Hero</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Welcome Eyebrow (English)</label>
                        <input
                          type="text"
                          value={heroEyebrowEn}
                          onChange={(e) => {
                            setHeroEyebrowEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-semibold text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">خوش آمدید (اردو)</label>
                        <input
                          type="text"
                          dir="rtl"
                          value={heroEyebrowUr}
                          onChange={(e) => {
                            setHeroEyebrowUr(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-semibold text-white font-urdu"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Mission Statement / H1 Headline (English)
                        </label>
                        <textarea
                          rows={2}
                          value={missionHeadlineEn}
                          onChange={(e) => {
                            setMissionHeadlineEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">
                          مشن کا پیغام (اردو)
                        </label>
                        <textarea
                          rows={2}
                          dir="rtl"
                          value={missionHeadlineUr}
                          onChange={(e) => {
                            setMissionHeadlineUr(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white font-urdu focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Vision Statement / Supporting Text (English)
                        </label>
                        <textarea
                          rows={2}
                          value={visionStatementEn}
                          onChange={(e) => {
                            setVisionStatementEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">
                          ویژن بیان (اردو)
                        </label>
                        <textarea
                          rows={2}
                          dir="rtl"
                          value={visionStatementUr}
                          onChange={(e) => {
                            setVisionStatementUr(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200 font-urdu"
                        />
                      </div>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-[#1b2b48]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-400">Homepage Hero Buttons</span>
                        <button
                          type="button"
                          onClick={() => {
                            setPrimaryCtaLabelEn('Learn More')
                            setPrimaryCtaLabelUr('مزید معلومات')
                            setPrimaryCtaUrl('/about')
                            setSecondaryCtaLabelEn('Our Management')
                            setSecondaryCtaLabelUr('ہماری انتظامیہ')
                            setSecondaryCtaUrl('/management')
                            saveToLocalStorage()
                          }}
                          className="text-[11px] font-bold text-sky-400 hover:text-sky-300 underline underline-offset-2 cursor-pointer"
                        >
                          Restore Defaults (Learn More / Our Management)
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 rounded-xl bg-[#131d31] border border-[#21355a] space-y-2">
                          <span className="text-[11px] font-bold text-sky-400 block">Primary Action Button</span>
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={primaryCtaLabelEn}
                              onChange={(e) => {
                                setPrimaryCtaLabelEn(e.target.value)
                                saveToLocalStorage()
                              }}
                              placeholder="Label EN"
                              className="px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white"
                            />
                            <input
                              type="text"
                              value={primaryCtaUrl}
                              onChange={(e) => {
                                setPrimaryCtaUrl(e.target.value)
                                saveToLocalStorage()
                              }}
                              placeholder="URL"
                              className="px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs font-mono text-sky-400"
                            />
                            <input
                              type="text"
                              dir="rtl"
                              value={primaryCtaLabelUr}
                              onChange={(e) => {
                                setPrimaryCtaLabelUr(e.target.value)
                                saveToLocalStorage()
                              }}
                              placeholder="اردو لیبل"
                              className="col-span-2 px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white font-urdu"
                            />
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-[#131d31] border border-[#21355a] space-y-2">
                          <span className="text-[11px] font-bold text-sky-400 block">Secondary Action Button</span>
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={secondaryCtaLabelEn}
                              onChange={(e) => {
                                setSecondaryCtaLabelEn(e.target.value)
                                saveToLocalStorage()
                              }}
                              placeholder="Label EN"
                              className="px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white"
                            />
                            <input
                              type="text"
                              value={secondaryCtaUrl}
                              onChange={(e) => {
                                setSecondaryCtaUrl(e.target.value)
                                saveToLocalStorage()
                              }}
                              placeholder="URL"
                              className="px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs font-mono text-sky-400"
                            />
                            <input
                              type="text"
                              dir="rtl"
                              value={secondaryCtaLabelUr}
                              onChange={(e) => {
                                setSecondaryCtaLabelUr(e.target.value)
                                saveToLocalStorage()
                              }}
                              placeholder="اردو لیبل"
                              className="col-span-2 px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white font-urdu"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 4: FAST DOCTOR SEARCH & SYMPTOM TRIAGE BAR */}
                  <div id="sec-search" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                          4
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                          Fast Doctor Search & Symptom Triage Bar
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveSection('Doctor Search Bar')}
                        className="px-2.5 py-1 rounded-lg bg-[#131d31] hover:bg-[#1b2b48] border border-[#21355a] text-sky-400 hover:text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Save className="h-3 w-3" />
                        <span>Save Search Bar</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">Search Placeholder (EN)</label>
                        <input
                          type="text"
                          value={searchPlaceholderEn}
                          onChange={(e) => {
                            setSearchPlaceholderEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1 font-urdu text-right">تلاش کا اشارہ (اردو)</label>
                        <input
                          type="text"
                          dir="rtl"
                          value={searchPlaceholderUr}
                          onChange={(e) => {
                            setSearchPlaceholderUr(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-white font-urdu"
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#1b2b48] space-y-2">
                      <span className="text-[11px] text-slate-400 font-semibold block">Interactive Symptom Filter Tags:</span>
                      <div className="flex items-center gap-2 flex-wrap">
                        {symptomTags.map((tag, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-lg bg-[#131d31] text-sky-300 border border-[#21355a] text-xs font-medium flex items-center gap-1.5"
                          >
                            <span>{tag}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* SECTION 5: HERO OPTICAL MEDIA CAROUSEL & CLINICAL VIDEO */}
                  <div id="sec-carousel" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                          5
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                          Hero Optical Media Carousel & Clinical Video
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[11px] text-slate-400 font-mono">5 Media Slides Configured</span>
                        <button
                          type="button"
                          onClick={() => handleSaveSection('Media Carousel')}
                          className="px-2.5 py-1 rounded-lg bg-[#131d31] hover:bg-[#1b2b48] border border-[#21355a] text-sky-400 hover:text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Save className="h-3 w-3" />
                          <span>Save Carousel</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">YouTube Video ID (Slide 0)</label>
                        <input
                          type="text"
                          value={heroVideoEmbedId}
                          onChange={(e) => {
                            setHeroVideoEmbedId(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-rose-400 font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Image Slide Display Duration</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="2"
                            max="15"
                            value={slideAutoAdvanceSeconds}
                            onChange={(e) => {
                              setSlideAutoAdvanceSeconds(Number(e.target.value))
                              saveToLocalStorage()
                            }}
                            className="w-24 px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white"
                          />
                          <span className="text-xs text-slate-400">seconds per image slide</span>
                        </div>
                      </div>
                    </div>

                    {/* Editable Slide Cards */}
                    <div className="space-y-3 pt-2 border-t border-[#1b2b48]">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-xs font-bold text-slate-300 block">Carousel Slide Titles, Descriptions & Photos:</span>
                        <button
                          type="button"
                          onClick={() => {
                            setCarouselSlides(DEFAULT_CAROUSEL_SLIDES)
                            saveToLocalStorage()
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-[#131d31] hover:bg-[#1b2b48] border border-[#21355a] text-sky-300 hover:text-white transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                          <span>Restore Default Facility Photos</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-3">
                        {carouselSlides.map((slide) => (
                          <div key={slide.id} className="p-3.5 rounded-xl bg-[#131d31] border border-[#21355a] space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-mono text-sky-400 font-bold uppercase">
                                Slide {slide.id}: {slide.id === 0 ? 'Official Video' : 'Facility Photo'}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={slide.titleEn}
                                onChange={(e) => {
                                  const val = e.target.value
                                  setCarouselSlides((prev) =>
                                    prev.map((s) => (s.id === slide.id ? { ...s, titleEn: val } : s))
                                  )
                                  saveToLocalStorage()
                                }}
                                placeholder="Slide Title (English)"
                                className="px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white font-bold"
                              />
                              <input
                                type="text"
                                dir="rtl"
                                value={slide.titleUr}
                                onChange={(e) => {
                                  const val = e.target.value
                                  setCarouselSlides((prev) =>
                                    prev.map((s) => (s.id === slide.id ? { ...s, titleUr: val } : s))
                                  )
                                  saveToLocalStorage()
                                }}
                                placeholder="سلائیڈ کا عنوان (اردو)"
                                className="px-2.5 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white font-urdu"
                              />
                            </div>
                            {slide.id > 0 && (
                              <StudioImageEditor
                                value={slide.image || DEFAULT_CAROUSEL_SLIDES.find(d => d.id === slide.id)?.image || ''}
                                onChange={(newUrl) => {
                                  setCarouselSlides((prev) =>
                                    prev.map((s) => (s.id === slide.id ? { ...s, image: newUrl || '' } : s))
                                  )
                                  saveToLocalStorage()
                                }}
                                label={`Slide ${slide.id} Background Photo (Change or Remove)`}
                                aspect="wide"
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* SECTION 6: FEATURED CONSULTANTS SHOWCASE (EXACT 8 LIVE HOMEPAGE CARDS) */}
                  <div id="sec-consultants" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                          6
                        </span>
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-sky-400 block">
                            Featured Consultants Showcase (8 Live Homepage Cards)
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Strict 1:1 mirror of FeaturedDoctorsSection.tsx on live public homepage
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('doctors')}
                        className="text-xs text-sky-400 hover:underline font-bold cursor-pointer"
                      >
                        Manage All {doctorsList.length} Doctors →
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      {featuredDoctorSlugs.map((slug) => {
                        const doc = doctorsList.find((d) => d.slug === slug || d.id === slug) || DOCTORS_DATA.find((d) => d.slug === slug || d.id === slug)
                        if (!doc) return null
                        const docImage = (doc as any).photo || (doc as any).imageUrl || (doc as any).image || null

                        return (
                          <div
                            key={doc.id}
                            className="p-4 rounded-xl bg-[#131d31] border border-[#21355a] space-y-3 flex flex-col justify-between"
                          >
                            <div className="space-y-2">
                              {/* Doctor Image with Quick Editor */}
                              <div className="flex items-center gap-3">
                                <StudioImageEditor
                                  value={docImage}
                                  onChange={async (newUrl) => {
                                    const updated = { ...doc, photo: newUrl, imageUrl: newUrl, portraitUrl: newUrl }
                                    await persistDoctorImmediate(updated as any)
                                  }}
                                  aspect="avatar"
                                  compact
                                  fallbackUrl={getCategoryDefaultAvatar({ category: 'doctor', gender: doc.gender, name: doc.name })}
                                  label={`Photo for ${doc.name}`}
                                />
                                <div className="min-w-0 flex-1">
                                  <strong className="text-xs font-extrabold text-white block truncate">{doc.name}</strong>
                                  <span className="text-[11px] text-sky-300 block truncate">{doc.specialty}</span>
                                  {doc.designation && (
                                    <span className="text-[10px] text-amber-300 font-semibold block truncate">
                                      {doc.designation}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="text-[10px] text-slate-400 space-y-1 pt-1 border-t border-[#1b2b48]">
                                <div className="flex items-center justify-between">
                                  <span>OPD Timings:</span>
                                  <a
                                    href="https://whatsapp.com/channel/0029Vb025tC5fM5RkDWJpQ3w"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-emerald-400 hover:underline font-bold"
                                  >
                                    View on WhatsApp
                                  </a>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span>Campus Location:</span>
                                  <span className="text-slate-300 font-mono">{doc.displayLocationName || 'Admin / Surgical Block'}</span>
                                </div>
                              </div>
                            </div>

                            <div className="pt-2 border-t border-[#21355a] text-[10px] flex items-center justify-between">
                              <span className="text-slate-400 truncate max-w-[130px]">{doc.displayQualification || 'PM&DC Consultant'}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTab('doctors')
                                  setEditingDoctor(doc)
                                }}
                                className="text-sky-400 hover:text-white text-[10px] font-bold flex items-center gap-0.5 cursor-pointer"
                              >
                                <Edit3 className="h-2.5 w-2.5" />
                                <span>Edit Profile</span>
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* SECTION 7: HUMANITARIAN & CLINICAL IMPACT (AUTHORITATIVE 8 METRICS) */}
                  <div id="sec-impact" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                          7
                        </span>
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">
                            Humanitarian & Clinical Impact (Authoritative 8 Metrics)
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Synchronized with Impact Report 2024–2025 on public homepage
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={impactReportPdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-[#131d31] border border-[#21355a] text-sky-400 text-xs font-bold flex items-center gap-1 hover:text-white"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          <span>Download PDF Report</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleSaveSection('Impact Metrics')}
                          className="px-2.5 py-1 rounded-lg bg-[#131d31] hover:bg-[#1b2b48] border border-[#21355a] text-emerald-400 hover:text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Save className="h-3 w-3" />
                          <span>Save Metrics</span>
                        </button>
                      </div>
                    </div>

                    {/* PDF URL config */}
                    <div className="p-3 rounded-xl bg-[#131d31] border border-[#21355a] flex items-center gap-2 text-xs">
                      <span className="text-slate-400 font-semibold shrink-0">Impact Report PDF URL:</span>
                      <input
                        type="text"
                        value={impactReportPdfUrl}
                        onChange={(e) => {
                          setImpactReportPdfUrl(e.target.value)
                          saveToLocalStorage()
                        }}
                        className="w-full px-2.5 py-1 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs font-mono text-sky-300"
                      />
                    </div>

                    {/* 8 Live Metric Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {/* 1. Safe deliveries */}
                      <div className="p-3.5 rounded-xl bg-[#131d31] border border-[#21355a] space-y-1.5">
                        <span className="text-[10px] uppercase font-bold text-sky-400">1. Safe Deliveries</span>
                        <input
                          type="text"
                          value={metric1Value}
                          onChange={(e) => {
                            setMetric1Value(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-base font-extrabold text-white bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={metric1LabelEn}
                          onChange={(e) => {
                            setMetric1LabelEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-xs text-slate-300 bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                        <textarea
                          rows={2}
                          value={metric1DescEn}
                          onChange={(e) => {
                            setMetric1DescEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-[10px] text-slate-400 bg-transparent focus:outline-none"
                        />
                      </div>

                      {/* 2. Subsidy */}
                      <div className="p-3.5 rounded-xl bg-[#131d31] border border-[#21355a] space-y-1.5">
                        <span className="text-[10px] uppercase font-bold text-sky-400">2. Subsidy (PKR)</span>
                        <input
                          type="text"
                          value={metric2Value}
                          onChange={(e) => {
                            setMetric2Value(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-base font-extrabold text-white bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={metric2LabelEn}
                          onChange={(e) => {
                            setMetric2LabelEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-xs text-slate-300 bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                        <textarea
                          rows={2}
                          value={metric2DescEn}
                          onChange={(e) => {
                            setMetric2DescEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-[10px] text-slate-400 bg-transparent focus:outline-none"
                        />
                      </div>

                      {/* 3. Annual clinical services */}
                      <div className="p-3.5 rounded-xl bg-[#131d31] border border-[#21355a] space-y-1.5">
                        <span className="text-[10px] uppercase font-bold text-sky-400">3. Annual Clinical Services</span>
                        <input
                          type="text"
                          value={metric3Value}
                          onChange={(e) => {
                            setMetric3Value(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-base font-extrabold text-white bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={metric3LabelEn}
                          onChange={(e) => {
                            setMetric3LabelEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-xs text-slate-300 bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                        <textarea
                          rows={2}
                          value={metric3DescEn}
                          onChange={(e) => {
                            setMetric3DescEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-[10px] text-slate-400 bg-transparent focus:outline-none"
                        />
                      </div>

                      {/* 4. Monthly Consultations */}
                      <div className="p-3.5 rounded-xl bg-[#131d31] border border-[#21355a] space-y-1.5">
                        <span className="text-[10px] uppercase font-bold text-sky-400">4. Monthly Consultations</span>
                        <input
                          type="text"
                          value={metric4Value}
                          onChange={(e) => {
                            setMetric4Value(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-base font-extrabold text-white bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={metric4LabelEn}
                          onChange={(e) => {
                            setMetric4LabelEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-xs text-slate-300 bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                        <textarea
                          rows={2}
                          value={metric4DescEn}
                          onChange={(e) => {
                            setMetric4DescEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-[10px] text-slate-400 bg-transparent focus:outline-none"
                        />
                      </div>

                      {/* 5. Diagnostic Lab Tests */}
                      <div className="p-3.5 rounded-xl bg-[#131d31] border border-[#21355a] space-y-1.5">
                        <span className="text-[10px] uppercase font-bold text-sky-400">5. Diagnostic Lab Tests</span>
                        <input
                          type="text"
                          value={metric5Value}
                          onChange={(e) => {
                            setMetric5Value(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-base font-extrabold text-white bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={metric5LabelEn}
                          onChange={(e) => {
                            setMetric5LabelEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-xs text-slate-300 bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                      </div>

                      {/* 6. Ultrasound & X-Ray / Month */}
                      <div className="p-3.5 rounded-xl bg-[#131d31] border border-[#21355a] space-y-1.5">
                        <span className="text-[10px] uppercase font-bold text-sky-400">6. Ultrasound & X-Ray / Month</span>
                        <input
                          type="text"
                          value={metric6Value}
                          onChange={(e) => {
                            setMetric6Value(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-base font-extrabold text-white bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={metric6LabelEn}
                          onChange={(e) => {
                            setMetric6LabelEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-xs text-slate-300 bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                      </div>

                      {/* 7. PWF Free / Subsidized Patients */}
                      <div className="p-3.5 rounded-xl bg-[#131d31] border border-[#21355a] space-y-1.5">
                        <span className="text-[10px] uppercase font-bold text-sky-400">7. PWF Free / Subsidized Patients</span>
                        <input
                          type="text"
                          value={metric7Value}
                          onChange={(e) => {
                            setMetric7Value(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-base font-extrabold text-white bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={metric7LabelEn}
                          onChange={(e) => {
                            setMetric7LabelEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-xs text-slate-300 bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                      </div>

                      {/* 8. Patient Welfare Direct Subsidy */}
                      <div className="p-3.5 rounded-xl bg-[#131d31] border border-[#21355a] space-y-1.5">
                        <span className="text-[10px] uppercase font-bold text-sky-400">8. Direct Patient Welfare Subsidy</span>
                        <input
                          type="text"
                          value={metric8Value}
                          onChange={(e) => {
                            setMetric8Value(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-base font-extrabold text-white bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={metric8LabelEn}
                          onChange={(e) => {
                            setMetric8LabelEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full text-xs text-slate-300 bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* SECTION 8: HEALTHCARE AT YOUR DOORSTEP (HOME SERVICES) */}
                  <div id="sec-doorstep" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                          8
                        </span>
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-sky-400 block">
                            Healthcare at Your Doorstep (Home Services)
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Synchronized with HomeServicesSection.tsx on live public homepage
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveSection('Home Services')}
                        className="px-2.5 py-1 rounded-lg bg-[#131d31] hover:bg-[#1b2b48] border border-[#21355a] text-sky-400 hover:text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Save className="h-3 w-3" />
                        <span>Save Home Services</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Heading (EN)</label>
                        <input
                          type="text"
                          value={homeServicesHeadingEn}
                          onChange={(e) => {
                            setHomeServicesHeadingEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">عنوان (اردو)</label>
                        <input
                          type="text"
                          dir="rtl"
                          value={homeServicesHeadingUr}
                          onChange={(e) => {
                            setHomeServicesHeadingUr(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-bold text-white font-urdu"
                        />
                      </div>
                    </div>

                    {/* 3 Live Home Services Cards with Photo Editor */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      {doorstepCards.map((card) => (
                        <div key={card.id} className="p-3.5 rounded-xl bg-[#131d31] border border-[#21355a] space-y-2.5 flex flex-col justify-between">
                          <div className="space-y-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 uppercase tracking-wider block w-fit">
                              {card.tagEn}
                            </span>
                            <input
                              type="text"
                              value={card.titleEn}
                              onChange={(e) => {
                                const val = e.target.value
                                setDoorstepCards((prev) =>
                                  prev.map((c) => (c.id === card.id ? { ...c, titleEn: val } : c))
                                )
                                saveToLocalStorage()
                              }}
                              placeholder="Service Title"
                              className="w-full text-xs font-bold text-white bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                            />
                            <textarea
                              rows={3}
                              value={card.descEn}
                              onChange={(e) => {
                                const val = e.target.value
                                setDoorstepCards((prev) =>
                                  prev.map((c) => (c.id === card.id ? { ...c, descEn: val } : c))
                                )
                                saveToLocalStorage()
                              }}
                              placeholder="Service description"
                              className="w-full text-[11px] text-slate-300 bg-transparent border-b border-[#21355a] pb-1 focus:outline-none"
                            />
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                              <span className="shrink-0 w-16">Phone:</span>
                              <input
                                type="text"
                                value={card.phone || ''}
                                onChange={(e) => {
                                  const val = e.target.value
                                  setDoorstepCards((prev) =>
                                    prev.map((c) => (c.id === card.id ? { ...c, phone: val } : c))
                                  )
                                  saveToLocalStorage()
                                }}
                                placeholder="e.g. 0311 1100330 Ext: 365"
                                className="flex-1 min-w-0 px-1.5 py-0.5 rounded bg-[#0c1424] border border-[#21355a] text-xs font-mono text-sky-400"
                              />
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                              <span className="shrink-0 w-16">WhatsApp:</span>
                              <input
                                type="text"
                                value={card.whatsapp || ''}
                                onChange={(e) => {
                                  const val = e.target.value
                                  setDoorstepCards((prev) =>
                                    prev.map((c) => (c.id === card.id ? { ...c, whatsapp: val } : c))
                                  )
                                  saveToLocalStorage()
                                }}
                                placeholder="e.g. 0301-1106666"
                                className="flex-1 min-w-0 px-1.5 py-0.5 rounded bg-[#0c1424] border border-[#21355a] text-xs font-mono text-emerald-400 font-bold"
                              />
                            </div>
                          </div>

                          {/* Image Editor for Service Card */}
                          <div className="pt-2 border-t border-[#1b2b48]">
                            <StudioImageEditor
                              value={card.image}
                              onChange={(newUrl) => {
                                setDoorstepCards((prev) =>
                                  prev.map((c) => (c.id === card.id ? { ...c, image: newUrl || '' } : c))
                                )
                                saveToLocalStorage()
                              }}
                              label="Service Photo"
                              aspect="wide"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* SECTION 9: GLOBAL WEBSITE FOOTER ARCHITECTURE */}
                  <div id="sec-footer" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-6">
                    <div className="flex items-center justify-between border-b border-[#1b2b48] pb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                          9
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                          Global Website Footer Architecture
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-950 text-sky-300 border border-sky-800">
                          Site-Wide Canonical Mirror
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className="text-xs text-sky-400 hover:underline font-bold cursor-pointer"
                      >
                        Advanced Settings →
                      </button>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      Standardized institutional footer providing Al-Khidmat Raazi mission & vision statements, official UAN hotline, 4-tier navigation matrix, verified social media channels, and Punjab Healthcare Commission (PHC) accreditation badge.
                    </p>

                    {/* 1. Mission & Vision */}
                    <div className="space-y-4 pt-2 border-t border-[#1b2b48]">
                      <span className="text-xs font-bold text-sky-300 uppercase tracking-wider block">
                        1. Institutional Mission & Vision Statements
                      </span>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-slate-300">
                            Footer Mission Statement (English)
                          </label>
                          <textarea
                            rows={3}
                            value={footerMissionEn}
                            onChange={(e) => {
                              setFooterMissionEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-slate-300">
                            فوٹر مشن کا پیغام (اردو)
                          </label>
                          <textarea
                            rows={3}
                            dir="rtl"
                            value={footerMissionUr}
                            onChange={(e) => {
                              setFooterMissionUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-slate-300">
                            Footer Vision Statement (English)
                          </label>
                          <textarea
                            rows={3}
                            value={footerVisionEn}
                            onChange={(e) => {
                              setVisionEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-slate-300">
                            فوٹر ویژن بیان (اردو)
                          </label>
                          <textarea
                            rows={3}
                            dir="rtl"
                            value={footerVisionUr}
                            onChange={(e) => {
                              setVisionUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 2. Global Contact Directory & Campus Address */}
                    <div className="space-y-4 pt-2 border-t border-[#1b2b48]">
                      <span className="text-xs font-bold text-sky-300 uppercase tracking-wider block">
                        2. Contact & Campus Information
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-slate-300">UAN Helpline Phone</label>
                          <input
                            type="text"
                            value={contactUan}
                            onChange={(e) => {
                              setContactUan(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-slate-300">Official Hospital Email</label>
                          <input
                            type="text"
                            value={contactEmail}
                            onChange={(e) => {
                              setContactEmail(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-slate-300">Operating Hours (English)</label>
                          <input
                            type="text"
                            value={contactHoursEn}
                            onChange={(e) => {
                              setContactHoursEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>
                        <div className="sm:col-span-2 space-y-1">
                          <label className="block text-xs font-semibold text-slate-300">Campus Physical Address (English)</label>
                          <input
                            type="text"
                            value={contactAddressEn}
                            onChange={(e) => {
                              setContactAddressEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-slate-300">پتہ (اردو)</label>
                          <input
                            type="text"
                            dir="rtl"
                            value={contactAddressUr}
                            onChange={(e) => {
                              setContactAddressUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 3. Official Social Channels */}
                    <div className="space-y-4 pt-2 border-t border-[#1b2b48]">
                      <span className="text-xs font-bold text-sky-300 uppercase tracking-wider block">
                        3. Verified Social Media Channels
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-slate-300">Facebook (Hospital)</label>
                          <input
                            type="text"
                            value={socialFacebook}
                            onChange={(e) => {
                              setSocialFacebook(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-slate-300">Facebook (Diagnostic Center)</label>
                          <input
                            type="text"
                            value={socialFacebookDiagnostic}
                            onChange={(e) => {
                              setSocialFacebookDiagnostic(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-slate-300">Instagram</label>
                          <input
                            type="text"
                            value={socialInstagram}
                            onChange={(e) => {
                              setSocialInstagram(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-slate-300">YouTube Channel</label>
                          <input
                            type="text"
                            value={socialYoutube}
                            onChange={(e) => {
                              setSocialYoutube(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-slate-300">LinkedIn</label>
                          <input
                            type="text"
                            value={socialLinkedin}
                            onChange={(e) => {
                              setSocialLinkedin(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-slate-300">TikTok</label>
                          <input
                            type="text"
                            value={socialTiktok}
                            onChange={(e) => {
                              setSocialTiktok(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-white"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 4. PHC Accreditation & Regulatory Badge */}
                    <div className="space-y-4 pt-2 border-t border-[#1b2b48]">
                      <span className="text-xs font-bold text-sky-300 uppercase tracking-wider block">
                        4. Healthcare Commission Accreditation & Regulatory License
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                        <div>
                          <StudioImageEditor
                            value={phcBadgeImage}
                            onChange={(newUrl) => {
                              setPhcBadgeImage(newUrl || '/media/phc-license-badge.png')
                              saveToLocalStorage()
                            }}
                            label="Punjab Healthcare Commission (PHC) Accreditation Badge Image"
                            aspect="wide"
                          />
                        </div>
                        <div className="space-y-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-300 mb-1">
                              PHC License Number
                            </label>
                            <input
                              type="text"
                              value={phcLicenseNo}
                              onChange={(e) => {
                                setPhcLicenseNo(e.target.value)
                                saveToLocalStorage()
                              }}
                              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-300 mb-1">
                              Licensure Classification
                            </label>
                            <input
                              type="text"
                              value={phcLicenseCategory}
                              onChange={(e) => {
                                setPhcLicenseCategory(e.target.value)
                                saveToLocalStorage()
                              }}
                              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ═══════════════════════════════════════════════════════════ */}
              {/* TAB 2: CONSULTANTS & SPECIALIST DIRECTORY                  */}
              {/* ═══════════════════════════════════════════════════════════ */}
              {activeTab === 'doctors' && (
                <div className="w-full max-w-[1550px] space-y-8 pb-16">
                  <div className="flex flex-wrap items-center justify-between border-b border-[#1b2b48] pb-4 gap-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <Users className="h-5 w-5 text-sky-400" />
                        <span>Consultants & Specialist Directory ({doctorsList.length} Doctors)</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Authoritative directory. Click <strong>Edit</strong> to update room number, timings, qualifications, or add new consultants.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAddingDoctor(true)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add Consultant</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveSection('Consultants Roster')}
                        disabled={saving}
                        className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-[#093e7d] text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
                      >
                        <Save className="h-4 w-4" />
                        <span>Save Consultants</span>
                      </button>
                    </div>
                  </div>

                  {/* Filter & Search Bar */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[260px] flex items-center">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none z-10 text-slate-400">
                        <Search className="h-4 w-4" />
                      </div>
                      <input
                        type="text"
                        dir="ltr"
                        value={doctorSearch}
                        onChange={(e) => setDoctorSearch(e.target.value)}
                        placeholder={`Search ${doctorsList.length} doctors by name, slug, room, or specialty...`}
                        style={{ paddingLeft: '2.5rem', paddingRight: '2.25rem' }}
                        className="w-full pl-10 !pl-10 pr-9 py-2 rounded-xl border border-[#21355a] bg-[#0c1424] text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                      />
                      {doctorSearch && (
                        <button
                          type="button"
                          onClick={() => setDoctorSearch('')}
                          className="absolute right-2.5 inset-y-0 my-auto h-6 w-6 flex items-center justify-center text-slate-400 hover:text-white rounded-md hover:bg-slate-800 cursor-pointer"
                          aria-label="Clear CMS doctor search"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <select
                      value={doctorDepartmentFilter}
                      onChange={(e) => setDoctorDepartmentFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[#21355a] bg-[#0c1424] text-xs font-semibold text-slate-300"
                    >
                      <option value="all">All Departments ({cmsDoctorDepartments.length})</option>
                      {cmsDoctorDepartments.map((dep) => (
                        <option key={dep.value} value={dep.value}>{dep.label}</option>
                      ))}
                    </select>

                    <select
                      value={doctorPilotFilter}
                      onChange={(e: any) => setDoctorPilotFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[#21355a] bg-[#0c1424] text-xs font-semibold text-slate-300"
                    >
                      <option value="all">All Timings Modes</option>
                      <option value="pilot">Pilot Testing (Configured Timings)</option>
                      <option value="whatsapp">WhatsApp Channel Only</option>
                    </select>

                    <select
                      value={doctorSort}
                      onChange={(e: any) => setDoctorSort(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[#21355a] bg-[#0c1424] text-xs font-semibold text-sky-300"
                    >
                      <option value="name">Sort by: Name (A-Z)</option>
                      <option value="dept">Sort by: Department</option>
                      <option value="room">Sort by: Room Code</option>
                    </select>

                    <span className="text-xs text-slate-400 font-semibold">
                      Showing {filteredDoctors.length} of {doctorsList.length}
                    </span>
                  </div>

                  {/* EDIT DOCTOR MODAL */}
                  {editingDoctor && (
                    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                      <div className="w-full max-w-xl bg-[#0c1424] border border-[#21355a] rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-[#1b2b48] pb-3">
                          <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                            <Edit3 className="h-4 w-4 text-sky-400" />
                            <span>Edit Consultant: {editingDoctor.name}</span>
                          </h3>
                          <button
                            type="button"
                            onClick={() => setEditingDoctor(null)}
                            className="p-1 rounded-lg text-slate-400 hover:text-white"
                          >
                            <X className="h-5 w-5" />
                          </button>
                        </div>

                        <form
                          onSubmit={async (e) => {
                            e.preventDefault()
                            if (!editingDoctor) return
                            const docToSave: Doctor = {
                              ...editingDoctor,
                              nameEn: editingDoctor.name,
                              displayName: editingDoctor.name,
                              displayNameEn: editingDoctor.name,
                              displayNameUr: editingDoctor.nameUr || editingDoctor.name,
                              specialtyEn: editingDoctor.specialty,
                              displaySpecialty: editingDoctor.specialty,
                              displaySpecialtyEn: editingDoctor.specialty,
                              departmentEn: editingDoctor.department,
                              qualification: editingDoctor.qualifications || editingDoctor.qualification,
                              displayQualification: editingDoctor.qualifications || editingDoctor.displayQualification,
                            }
                            setEditingDoctor(null)
                            await persistDoctorImmediate(docToSave)
                          }}
                          className="space-y-3.5 text-xs"
                        >
                          {/* Official Doctor Photograph with Change / Remove Image */}
                          <div className="p-3 rounded-xl bg-[#131d31] border border-[#21355a] space-y-1.5">
                            <StudioImageEditor
                              value={(editingDoctor as any).photo || (editingDoctor as any).imageUrl || (editingDoctor as any).portraitUrl || null}
                              onChange={(newUrl) =>
                                setEditingDoctor({
                                  ...editingDoctor,
                                  photo: newUrl,
                                  imageUrl: newUrl,
                                  portraitUrl: newUrl,
                                } as any)
                              }
                              fallbackUrl={getCategoryDefaultAvatar({ category: 'doctor', gender: editingDoctor.gender, name: editingDoctor.name })}
                              label="Official Consultant Photograph (Change or Remove Image)"
                              aspect="square"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Full Name (English)</label>
                              <input
                                type="text"
                                value={editingDoctor.name}
                                onChange={(e) => setEditingDoctor({ ...editingDoctor, name: e.target.value })}
                                required
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white font-bold"
                              />
                            </div>
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1 font-urdu text-right">نام (اردو)</label>
                              <input
                                type="text"
                                dir="rtl"
                                value={editingDoctor.nameUr || ''}
                                onChange={(e) => setEditingDoctor({ ...editingDoctor, nameUr: e.target.value })}
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white font-urdu"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Clinical Specialty</label>
                              <input
                                type="text"
                                list="cms-specialties-datalist"
                                value={editingDoctor.specialty}
                                onChange={(e) => setEditingDoctor({ ...editingDoctor, specialty: e.target.value })}
                                required
                                placeholder="Choose or type any new specialty"
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-sky-300 font-semibold"
                              />
                              <datalist id="cms-specialties-datalist">
                                {Array.from(new Set(doctorsList.map(d => d.specialty).filter(Boolean))).sort().map(sp => (
                                  <option key={sp} value={sp} />
                                ))}
                              </datalist>
                            </div>
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Department</label>
                              <input
                                type="text"
                                list="cms-departments-datalist"
                                value={editingDoctor.department}
                                onChange={(e) => {
                                  const val = e.target.value
                                  const slug = val.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || editingDoctor.departmentSlug || 'general'
                                  setEditingDoctor({ ...editingDoctor, department: val, departmentSlug: slug })
                                }}
                                required
                                placeholder="Choose or type any new department"
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white font-semibold"
                              />
                              <datalist id="cms-departments-datalist">
                                {cmsDoctorDepartments.map(dep => (
                                  <option key={dep.value} value={dep.label} />
                                ))}
                              </datalist>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Room / Location Code</label>
                              <input
                                type="text"
                                value={editingDoctor.displayLocationCode || ''}
                                onChange={(e) => setEditingDoctor({ ...editingDoctor, displayLocationCode: e.target.value })}
                                placeholder="e.g. R-5, NICU, OT"
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white font-mono text-xs mb-1.5"
                              />
                              <div className="flex items-center flex-wrap gap-1">
                                {HOSPITAL_ROOM_LOCATIONS.map((loc) => {
                                  const active = normalizeLocationCode(editingDoctor.displayLocationCode) === loc
                                  return (
                                    <button
                                      key={loc}
                                      type="button"
                                      onClick={() => setEditingDoctor({ ...editingDoctor, displayLocationCode: active ? '' : loc })}
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono border cursor-pointer transition-colors ${
                                        active
                                          ? 'bg-emerald-600 text-white border-emerald-400'
                                          : 'bg-[#0e1525] text-slate-400 border-[#21355a] hover:text-white'
                                      }`}
                                    >
                                      {loc}
                                    </button>
                                  )
                                })}
                              </div>
                            </div>
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Qualifications</label>
                              <input
                                type="text"
                                value={editingDoctor.qualifications || ''}
                                onChange={(e) => setEditingDoctor({ ...editingDoctor, qualifications: e.target.value })}
                                placeholder="e.g. MBBS, FCPS, MRCP"
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-slate-200"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Designation / Title</label>
                              <input
                                type="text"
                                value={editingDoctor.designation || ''}
                                onChange={(e) => setEditingDoctor({ ...editingDoctor, designation: e.target.value, designationEn: e.target.value })}
                                placeholder="e.g. Consultant Specialist"
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-slate-200"
                              />
                            </div>
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Description / Clinical Bio (EN)</label>
                              <textarea
                                rows={2}
                                value={editingDoctor.bioEn || ''}
                                onChange={(e) => setEditingDoctor({ ...editingDoctor, bioEn: e.target.value })}
                                placeholder="Clinical focus and biography..."
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-slate-200"
                              />
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-[#131d31] border border-[#21355a] space-y-2">
                            <span className="text-[11px] font-bold text-sky-400 block">Schedule Display Mode</span>
                            <div className="flex items-center gap-4">
                              <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                                <input
                                  type="radio"
                                  name="docScheduleMode"
                                  checked={editingDoctor.id === 'dr-haroon-rashid' || editingDoctor.id === 'dr-raffia-shahid'}
                                  onChange={() => {
                                    setEditingDoctor({ ...editingDoctor, scheduleStatus: 'approved' })
                                  }}
                                  className="accent-emerald-500"
                                />
                                <span>Pilot Testing (Active OPD Hours)</span>
                              </label>
                              <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                                <input
                                  type="radio"
                                  name="docScheduleMode"
                                  checked={editingDoctor.id !== 'dr-haroon-rashid' && editingDoctor.id !== 'dr-raffia-shahid'}
                                  onChange={() => {
                                    setEditingDoctor({ ...editingDoctor, scheduleStatus: 'pending' })
                                  }}
                                  className="accent-sky-500"
                                />
                                <span>Official WhatsApp Channel</span>
                              </label>
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#1b2b48]">
                            <button
                              type="button"
                              onClick={() => setEditingDoctor(null)}
                              className="px-3.5 py-1.5 rounded-xl border border-[#21355a] bg-[#131d31] text-slate-300 hover:text-white"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 shadow-md"
                            >
                              <Check className="h-4 w-4" />
                              <span>Save Consultant</span>
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}

                  {/* ADD NEW DOCTOR MODAL */}
                  {isAddingDoctor && (
                    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                      <div className="w-full max-w-xl bg-[#0c1424] border border-[#21355a] rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-[#1b2b48] pb-3">
                          <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                            <Plus className="h-4 w-4 text-emerald-400" />
                            <span>Add New Consultant to Directory</span>
                          </h3>
                          <button
                            type="button"
                            onClick={() => setIsAddingDoctor(false)}
                            className="p-1 rounded-lg text-slate-400 hover:text-white"
                          >
                            <X className="h-5 w-5" />
                          </button>
                        </div>

                        <form
                          onSubmit={async (e) => {
                            e.preventDefault()
                            if (!newDoctorDraft.name) return
                            const baseSlug = newDoctorDraft.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `consultant-${Date.now()}`
                            const slugExists = doctorsList.some(d => (d.slug || '').toLowerCase() === baseSlug)
                            const slug = slugExists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug
                            const newDoc: Doctor = {
                              id: `doc-${Date.now()}`,
                              slug: slug,
                              displayName: newDoctorDraft.name,
                              displayNameEn: newDoctorDraft.name,
                              displayNameUr: newDoctorDraft.nameUr || newDoctorDraft.name,
                              name: newDoctorDraft.name,
                              nameEn: newDoctorDraft.name,
                              nameUr: newDoctorDraft.nameUr || newDoctorDraft.name,
                              cleanName: newDoctorDraft.name.replace(/^Dr\.?\s*/i, ''),
                              displaySpecialty: newDoctorDraft.specialty || 'General Specialist',
                              displaySpecialtyEn: newDoctorDraft.specialty || 'General Specialist',
                              displaySpecialtyUr: newDoctorDraft.specialty || 'جنرل اسپیشلسٹ',
                              specialty: newDoctorDraft.specialty || 'General Specialist',
                              specialtyEn: newDoctorDraft.specialty || 'General Specialist',
                              specialtyUr: newDoctorDraft.specialty || 'جنرل اسپیشلسٹ',
                              department: newDoctorDraft.department || 'Medicine',
                              departmentEn: newDoctorDraft.department || 'Medicine',
                              departmentUr: 'شعبہ میڈیسن',
                              departmentSlug: newDoctorDraft.departmentSlug || 'medicine',
                              facilitySlug: 'main-hospital',
                              displayQualification: newDoctorDraft.qualifications || 'PM&DC Recognized',
                              qualification: newDoctorDraft.qualifications || 'PM&DC Recognized',
                              qualifications: newDoctorDraft.qualifications || 'PM&DC Recognized',
                              days: 'OPD Schedule via Official WhatsApp',
                              daysEn: 'OPD Schedule via Official WhatsApp',
                              daysUr: 'او پی ڈی شیڈول بذریعہ واٹس ایپ',
                              timings: 'Timings via Official WhatsApp Channel',
                              timingsEn: 'Timings via Official WhatsApp Channel',
                              timingsUr: 'اوقات بذریعہ آفیشل واٹس ایپ چینل',
                              scheduleEn: 'Check Official WhatsApp Channel for Daily Roster',
                              scheduleUr: 'روزانہ کے شیڈول کے لیے واٹس ایپ چینل دیکھیں',
                              designation: 'Consultant Specialist',
                              designationEn: 'Consultant Specialist',
                              designationUr: 'کنسلٹنٹ اسپیشلسٹ',
                              bioEn: newDoctorDraft.bioEn || '',
                              contactPhone: '051 111 122 333',
                              verified: true,
                              portraitUrl: null,
                              displayLocationCode: newDoctorDraft.displayLocationCode || 'OPD',
                              displayLocationName: 'Main OPD Complex',
                              displayLocationNameUr: 'مین او پی ڈی کمپلیکس',
                              displayDays: null,
                              displayDaysEn: null,
                              displayDaysUr: null,
                              displayTimings: null,
                              displayTimingsEn: null,
                              displayTimingsUr: null,
                              mapUrl: null,
                              hasImage: false,
                              imageUrl: null,
                              specialtyStatus: 'approved',
                              scheduleStatus: 'pending',
                              locationStatus: 'confirmed_mapped',
                              activeStatus: 'active',
                            }
                            setIsAddingDoctor(false)
                            await persistDoctorImmediate(newDoc, true)
                          }}
                          className="space-y-3.5 text-xs"
                        >
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Doctor Name (EN)</label>
                              <input
                                type="text"
                                required
                                value={newDoctorDraft.name || ''}
                                onChange={(e) => setNewDoctorDraft({ ...newDoctorDraft, name: e.target.value })}
                                placeholder="e.g. Dr. Ahmad Khan"
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white font-bold"
                              />
                            </div>
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1 font-urdu text-right">ڈاکٹر کا نام (اردو)</label>
                              <input
                                type="text"
                                dir="rtl"
                                value={newDoctorDraft.nameUr || ''}
                                onChange={(e) => setNewDoctorDraft({ ...newDoctorDraft, nameUr: e.target.value })}
                                placeholder="مثلاً: ڈاکٹر احمد خان"
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white font-urdu"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Specialty</label>
                              <input
                                type="text"
                                required
                                value={newDoctorDraft.specialty || ''}
                                onChange={(e) => setNewDoctorDraft({ ...newDoctorDraft, specialty: e.target.value })}
                                placeholder="e.g. Consultant Cardiologist"
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-sky-300 font-semibold"
                              />
                            </div>
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Department</label>
                              <select
                                value={newDoctorDraft.departmentSlug || 'medicine'}
                                onChange={(e) => {
                                  const slug = e.target.value
                                  const name = slug.charAt(0).toUpperCase() + slug.slice(1)
                                  setNewDoctorDraft({ ...newDoctorDraft, departmentSlug: slug, department: name })
                                }}
                                className="w-full px-3 py-2 rounded-lg bg-[#131d31] border border-[#21355a] text-white"
                              >
                                <option value="medicine">Internal Medicine</option>
                                <option value="pediatrics">Pediatrics & NICU</option>
                                <option value="orthopaedics">Orthopaedics</option>
                                <option value="gynecology">Gynecology</option>
                                <option value="cardiology">Cardiology</option>
                                <option value="surgery">General Surgery</option>
                                <option value="ophthalmology">Ophthalmology</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Room Location Code</label>
                              <input
                                type="text"
                                value={newDoctorDraft.displayLocationCode || ''}
                                onChange={(e) => setNewDoctorDraft({ ...newDoctorDraft, displayLocationCode: e.target.value })}
                                placeholder="e.g. R-5, NICU, OT"
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white font-mono text-xs mb-1.5"
                              />
                              <div className="flex items-center flex-wrap gap-1">
                                {HOSPITAL_ROOM_LOCATIONS.map((loc) => {
                                  const active = normalizeLocationCode(newDoctorDraft.displayLocationCode) === loc
                                  return (
                                    <button
                                      key={loc}
                                      type="button"
                                      onClick={() => setNewDoctorDraft({ ...newDoctorDraft, displayLocationCode: active ? '' : loc })}
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono border cursor-pointer transition-colors ${
                                        active
                                          ? 'bg-emerald-600 text-white border-emerald-400'
                                          : 'bg-[#0e1525] text-slate-400 border-[#21355a] hover:text-white'
                                      }`}
                                    >
                                      {loc}
                                    </button>
                                  )
                                })}
                              </div>
                            </div>
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Qualifications</label>
                              <input
                                type="text"
                                value={newDoctorDraft.qualifications || ''}
                                onChange={(e) => setNewDoctorDraft({ ...newDoctorDraft, qualifications: e.target.value })}
                                placeholder="e.g. MBBS, FCPS"
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-slate-200"
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#1b2b48]">
                            <button
                              type="button"
                              onClick={() => setIsAddingDoctor(false)}
                              className="px-3.5 py-1.5 rounded-xl border border-[#21355a] bg-[#131d31] text-slate-300 hover:text-white"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 shadow-md"
                            >
                              <Plus className="h-4 w-4" />
                              <span>Add to Roster</span>
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}

                  {/* Doctors List Cards */}
                  <div className="space-y-3">
                    {sortedDoctors.map((doc) => {
                      const isPilot = doc.id === 'dr-haroon-rashid' || doc.id === 'dr-raffia-shahid'

                      return (
                        <div
                          key={doc.id}
                          className="p-4 rounded-2xl bg-[#0c1424] border border-[#1b2b48] hover:border-[#2a4577] transition-all flex flex-wrap items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3">
                            <StudioImageEditor
                              value={(doc as any).photo || (doc as any).imageUrl || (doc as any).portraitUrl || null}
                              fallbackUrl={getCategoryDefaultAvatar({ category: 'doctor', gender: doc.gender, name: doc.name })}
                              onChange={async (newUrl) => {
                                const updated = { ...doc, photo: newUrl, imageUrl: newUrl, portraitUrl: newUrl }
                                await persistDoctorImmediate(updated as any)
                              }}
                              aspect="avatar"
                              compact
                              label={`Photo for ${doc.name}`}
                            />
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <strong className="text-sm font-extrabold text-white">{doc.name}</strong>
                              {isPilot ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wide">
                                  Active Pilot Testing
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400 uppercase tracking-wide">
                                  OPD: WhatsApp Channel
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-400 font-medium">
                              {doc.specialty} · {doc.qualifications || 'PM&DC Recognized Specialist'}
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-3">
                              <span>{doc.department}</span>
                              <span>·</span>
                              <span className="text-slate-300 font-semibold">{doc.displayLocationCode || 'Main OPD'}</span>
                            </div>
                          </div>
                          </div>

                          <div className="text-right space-y-1.5 flex flex-col items-end">
                            {isPilot ? (
                              <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 justify-end">
                                <Clock className="h-3.5 w-3.5 text-emerald-400" />
                                <span>Configured OPD Hours Active</span>
                              </div>
                            ) : (
                              <a
                                href="https://whatsapp.com/channel/0029Vb025tC5fM5RkDWJpQ3w"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline font-semibold"
                              >
                                <span>Timings on Official WhatsApp</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingDoctor(doc)}
                                className="px-2.5 py-1 rounded-lg bg-[#131d31] hover:bg-[#1b2b48] border border-[#21355a] text-sky-400 hover:text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="h-3 w-3" />
                                <span>Edit Details</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* ═══════════════════════════════════════════════════════════ */}
              {/* TAB 3: DEPARTMENTS & SPECIALTIES (EDITABLE)                 */}
              {/* ═══════════════════════════════════════════════════════════ */}
              {activeTab === 'departments' && (
                <div className="w-full max-w-[1550px] space-y-8 pb-16">
                  <div className="flex flex-wrap items-center justify-between border-b border-[#1b2b48] pb-4 gap-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <Stethoscope className="h-5 w-5 text-sky-400" />
                        <span>Clinical Departments & Specialties ({departmentsList.length} Core Departments)</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Synchronized with <code>src/lib/data/departments.ts</code>. Click <strong>Edit</strong> on any card to update head, hours, or description.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAddingDepartment(true)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add Department</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveSection('Departments')}
                        disabled={saving}
                        className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-[#093e7d] text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md"
                      >
                        <Save className="h-4 w-4" />
                        <span>Save Departments</span>
                      </button>
                    </div>
                  </div>

                  {/* ADD DEPARTMENT MODAL */}
                  {isAddingDepartment && (
                    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                      <div className="w-full max-w-lg bg-[#0c1424] border border-[#21355a] rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-[#1b2b48] pb-3">
                          <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                            <Plus className="h-4 w-4 text-emerald-400" />
                            <span>Add New Clinical Department</span>
                          </h3>
                          <button
                            type="button"
                            onClick={() => setIsAddingDepartment(false)}
                            className="p-1 rounded-lg text-slate-400 hover:text-white"
                          >
                            <X className="h-5 w-5" />
                          </button>
                        </div>

                        <form
                          onSubmit={(e) => {
                            e.preventDefault()
                            if (!newDeptDraft.nameEn) return
                            const slug = newDeptDraft.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
                            const newDept: Department = {
                              id: slug,
                              slug: slug,
                              nameEn: newDeptDraft.nameEn,
                              nameUr: newDeptDraft.nameUr || newDeptDraft.nameEn,
                              subEn: 'Outpatient clinical care & specialist diagnosis',
                              subUr: 'او پی ڈی اور تشخیصی نگہداشت',
                              descEn: newDeptDraft.descEn || 'Comprehensive clinical care and diagnostics.',
                              descUr: 'جامع تشخیصی اور طبی سہولیات',
                              clinicalServicesEn: ['OPD Clinics', 'Specialist Consultations'],
                              clinicalServicesUr: ['او پی ڈی کلینکس', 'کنسلٹنٹ معائنہ'],
                              headEn: newDeptDraft.headEn,
                              headUr: 'کنسلٹنٹ ٹیم',
                              timingEn: newDeptDraft.timingEn,
                              timingUr: 'پیر تا ہفتہ: صبح ۸ تا رات ۱۰ بجے',
                              locationEn: newDeptDraft.locationEn,
                              locationUr: 'مرکزی ہسپتال کمپلیکس',
                              facilitySlug: 'main-hospital',
                              buildingSlug: 'opd-building',
                              floorSlug: 'ground-floor',
                              phone: '051 111 122 333',
                              iconName: 'Stethoscope',
                              faqs: [],
                            }
                            setDepartmentsList((prev) => [...prev, newDept])
                            setIsAddingDepartment(false)
                            saveToLocalStorage()
                            setToastType('success')
                            setToastMessage(`✅ Added ${newDept.nameEn} to departments list!`)
                          }}
                          className="space-y-3.5 text-xs"
                        >
                          <div>
                            <label className="block text-slate-300 font-semibold mb-1">Department Name (English)</label>
                            <input
                              type="text"
                              required
                              value={newDeptDraft.nameEn}
                              onChange={(e) => setNewDeptDraft({ ...newDeptDraft, nameEn: e.target.value })}
                              placeholder="e.g. Dermatology & Skin Care"
                              className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-300 font-semibold mb-1 font-urdu text-right">شعبہ کا نام (اردو)</label>
                            <input
                              type="text"
                              dir="rtl"
                              value={newDeptDraft.nameUr}
                              onChange={(e) => setNewDeptDraft({ ...newDeptDraft, nameUr: e.target.value })}
                              placeholder="مثلاً: شعبہ امراض جلد"
                              className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white font-urdu"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-300 font-semibold mb-1">Description (English)</label>
                            <textarea
                              rows={2}
                              value={newDeptDraft.descEn}
                              onChange={(e) => setNewDeptDraft({ ...newDeptDraft, descEn: e.target.value })}
                              placeholder="Summary of clinical services..."
                              className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Head of Department</label>
                              <input
                                type="text"
                                value={newDeptDraft.headEn}
                                onChange={(e) => setNewDeptDraft({ ...newDeptDraft, headEn: e.target.value })}
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Clinic Hours</label>
                              <input
                                type="text"
                                value={newDeptDraft.timingEn}
                                onChange={(e) => setNewDeptDraft({ ...newDeptDraft, timingEn: e.target.value })}
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-emerald-400 font-bold"
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#1b2b48]">
                            <button
                              type="button"
                              onClick={() => setIsAddingDepartment(false)}
                              className="px-3.5 py-1.5 rounded-xl border border-[#21355a] bg-[#131d31] text-slate-300 hover:text-white"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 shadow-md"
                            >
                              <Plus className="h-4 w-4" />
                              <span>Add Department</span>
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {departmentsList.map((dept) => {
                      const isEditing = editingDepartmentId === dept.id

                      return (
                        <div key={dept.id} className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-3 flex flex-col justify-between">
                          {isEditing ? (
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <strong className="text-xs text-sky-400 font-bold uppercase">Editing Department</strong>
                                <button
                                  type="button"
                                  onClick={() => setEditingDepartmentId(null)}
                                  className="text-xs text-slate-400 hover:text-white"
                                >
                                  ✕ Done
                                </button>
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-300 mb-1">Name (EN)</label>
                                <input
                                  type="text"
                                  value={dept.nameEn}
                                  onChange={(e) => {
                                    const val = e.target.value
                                    setDepartmentsList((prev) =>
                                      prev.map((d) => (d.id === dept.id ? { ...d, nameEn: val } : d))
                                    )
                                    saveToLocalStorage()
                                  }}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-white font-bold"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-300 mb-1">Description (EN)</label>
                                <textarea
                                  rows={2}
                                  value={dept.descEn}
                                  onChange={(e) => {
                                    const val = e.target.value
                                    setDepartmentsList((prev) =>
                                      prev.map((d) => (d.id === dept.id ? { ...d, descEn: val } : d))
                                    )
                                    saveToLocalStorage()
                                  }}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-slate-200"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div>
                                  <label className="block text-[10px] text-slate-400">Head of Dept</label>
                                  <input
                                    type="text"
                                    value={dept.headEn}
                                    onChange={(e) => {
                                      const val = e.target.value
                                      setDepartmentsList((prev) =>
                                        prev.map((d) => (d.id === dept.id ? { ...d, headEn: val } : d))
                                      )
                                      saveToLocalStorage()
                                    }}
                                    className="w-full px-2 py-1 rounded bg-[#131d31] border border-[#21355a] text-xs text-white"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] text-slate-400">Hours</label>
                                  <input
                                    type="text"
                                    value={dept.timingEn}
                                    onChange={(e) => {
                                      const val = e.target.value
                                      setDepartmentsList((prev) =>
                                        prev.map((d) => (d.id === dept.id ? { ...d, timingEn: val } : d))
                                      )
                                      saveToLocalStorage()
                                    }}
                                    className="w-full px-2 py-1 rounded bg-[#131d31] border border-[#21355a] text-xs text-emerald-400"
                                  />
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="flex items-start justify-between">
                                <div>
                                  <h3 className="text-sm font-extrabold text-white">{dept.nameEn}</h3>
                                  <span className="text-xs text-sky-400 font-urdu">{dept.nameUr}</span>
                                </div>
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#131d31] text-slate-300 border border-[#21355a]">
                                  {doctorsList.filter((d) => d.departmentSlug === dept.slug).length} Consultants
                                </span>
                              </div>

                              <p className="text-xs text-slate-300 leading-relaxed mt-2">{dept.descEn}</p>

                              <div className="pt-2 mt-2 border-t border-[#1b2b48] space-y-1 text-[11px] text-slate-400">
                                <div>
                                  <span>Location: </span>
                                  <strong className="text-slate-200">{dept.locationEn}</strong>
                                </div>
                                <div>
                                  <span>Head of Dept: </span>
                                  <strong className="text-sky-300">{dept.headEn}</strong>
                                </div>
                                <div>
                                  <span>Clinic Hours: </span>
                                  <span className="text-emerald-400">{dept.timingEn}</span>
                                </div>
                              </div>
                            </div>
                          )}

                          <div className="pt-2 border-t border-[#1b2b48] flex items-center justify-between text-[11px]">
                            <button
                              type="button"
                              onClick={() => setEditingDepartmentId(isEditing ? null : dept.id)}
                              className="text-sky-400 hover:text-white font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>{isEditing ? 'Close Edit' : 'Edit Department'}</span>
                            </button>
                            <Link href={`/departments/${dept.slug}`} target="_blank" className="text-sky-400 hover:underline flex items-center gap-1 font-bold">
                              <span>View Public Page</span>
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* ═══════════════════════════════════════════════════════════ */}
              {/* TAB 4: SERVICES CATALOG (EDITABLE)                          */}
              {/* ═══════════════════════════════════════════════════════════ */}
              {activeTab === 'services' && (
                <div className="w-full max-w-[1550px] space-y-8 pb-16">
                  <div className="flex flex-wrap items-center justify-between border-b border-[#1b2b48] pb-4 gap-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <HeartHandshake className="h-5 w-5 text-sky-400" />
                        <span>Hospital Services Catalog ({servicesList.length} Services)</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Synchronized with <code>src/lib/data/services.ts</code> and <code>/services</code> page. Click <strong>Edit</strong> to modify descriptions.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAddingService(true)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add Service</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveSection('Services')}
                        disabled={saving}
                        className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-[#093e7d] text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md"
                      >
                        <Save className="h-4 w-4" />
                        <span>Save Services</span>
                      </button>
                    </div>
                  </div>

                  {/* ADD SERVICE MODAL */}
                  {isAddingService && (
                    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                      <div className="w-full max-w-lg bg-[#0c1424] border border-[#21355a] rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-[#1b2b48] pb-3">
                          <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                            <Plus className="h-4 w-4 text-emerald-400" />
                            <span>Add New Clinical Service</span>
                          </h3>
                          <button
                            type="button"
                            onClick={() => setIsAddingService(false)}
                            className="p-1 rounded-lg text-slate-400 hover:text-white"
                          >
                            <X className="h-5 w-5" />
                          </button>
                        </div>

                        <form
                          onSubmit={(e) => {
                            e.preventDefault()
                            if (!newServiceDraft.nameEn) return
                            const slug = newServiceDraft.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
                            const newSrv: ClinicalService = {
                              id: slug,
                              slug: slug,
                              nameEn: newServiceDraft.nameEn,
                              nameUr: newServiceDraft.nameUr || newServiceDraft.nameEn,
                              categoryEn: newServiceDraft.categoryEn,
                              categoryUr: 'طبی خدمات',
                              plainDescriptionEn: newServiceDraft.plainDescriptionEn || 'High-quality patient care service.',
                              plainDescriptionUr: 'اعلیٰ ترین طبی نگہداشت',
                              fullDescriptionEn: newServiceDraft.plainDescriptionEn || 'High-quality patient care service.',
                              fullDescriptionUr: 'اعلیٰ ترین طبی نگہداشت',
                              highlightsEn: ['Advanced clinical equipment', 'Qualified specialist staff'],
                              highlightsUr: ['جدید طبی آلات', 'ماہر عملہ'],
                              whatToExpectEn: ['Prompt medical triage', 'Comfortable patient care'],
                              whatToExpectUr: ['فوری معائنہ'],
                              preparationEn: 'Bring previous prescription or hospital slip.',
                              preparationUr: 'سابقہ پرچی ہمراہ لائیں',
                              locationEn: newServiceDraft.locationEn,
                              locationUr: 'گراؤنڈ فلور',
                              facilitySlug: 'main-hospital',
                              buildingSlug: 'main-building',
                              floorSlug: 'ground-floor',
                              roomInfoEn: 'Service Desk',
                              roomInfoUr: 'سروس کاؤنٹر',
                              timingEn: newServiceDraft.is247 ? '24/7 Round the Clock' : 'Mon – Sat: 8:00 AM – 8:00 PM',
                              timingUr: newServiceDraft.is247 ? 'چوبیس گھنٹے دستیاب' : 'صبح ۸ تا شام ۸ بجے',
                              doctorSlugs: [],
                              phone: '051 111 122 333',
                              walkIn: true,
                              is247: newServiceDraft.is247,
                              faqs: [],
                            }
                            setServicesList((prev) => [...prev, newSrv])
                            setIsAddingService(false)
                            saveToLocalStorage()
                            setToastType('success')
                            setToastMessage(`✅ Added ${newSrv.nameEn} to services catalog!`)
                          }}
                          className="space-y-3.5 text-xs"
                        >
                          <div>
                            <label className="block text-slate-300 font-semibold mb-1">Service Name (English)</label>
                            <input
                              type="text"
                              required
                              value={newServiceDraft.nameEn}
                              onChange={(e) => setNewServiceDraft({ ...newServiceDraft, nameEn: e.target.value })}
                              placeholder="e.g. Endoscopy & Colonoscopy Unit"
                              className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-300 font-semibold mb-1 font-urdu text-right">سروس کا نام (اردو)</label>
                            <input
                              type="text"
                              dir="rtl"
                              value={newServiceDraft.nameUr}
                              onChange={(e) => setNewServiceDraft({ ...newServiceDraft, nameUr: e.target.value })}
                              placeholder="مثلاً: شعبہ اینڈوسکوپی"
                              className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white font-urdu"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-slate-300 font-semibold mb-1">Category</label>
                              <select
                                value={newServiceDraft.categoryEn}
                                onChange={(e) => setNewServiceDraft({ ...newServiceDraft, categoryEn: e.target.value })}
                                className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white"
                              >
                                <option value="Acute Critical Care">Acute Critical Care</option>
                                <option value="Diagnostics">Diagnostics</option>
                                <option value="Imaging & Scans">Imaging & Scans</option>
                                <option value="Medicines & Supplies">Medicines & Supplies</option>
                              </select>
                            </div>
                            <div className="flex items-center pt-5">
                              <label className="flex items-center gap-2 text-white font-bold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={newServiceDraft.is247}
                                  onChange={(e) => setNewServiceDraft({ ...newServiceDraft, is247: e.target.checked })}
                                  className="accent-rose-500 rounded"
                                />
                                <span>24/7 Emergency Service</span>
                              </label>
                            </div>
                          </div>
                          <div>
                            <label className="block text-slate-300 font-semibold mb-1">Plain Description (English)</label>
                            <textarea
                              rows={2}
                              value={newServiceDraft.plainDescriptionEn}
                              onChange={(e) => setNewServiceDraft({ ...newServiceDraft, plainDescriptionEn: e.target.value })}
                              placeholder="Clinical purpose and capabilities..."
                              className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-white"
                            />
                          </div>
                          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#1b2b48]">
                            <button
                              type="button"
                              onClick={() => setIsAddingService(false)}
                              className="px-3.5 py-1.5 rounded-xl border border-[#21355a] bg-[#131d31] text-slate-300 hover:text-white"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 shadow-md"
                            >
                              <Plus className="h-4 w-4" />
                              <span>Add Service</span>
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}

                  {/* Categories Filter */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {['all', 'Acute Critical Care', 'Diagnostics', 'Imaging & Scans', 'Medicines & Supplies'].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setServiceCategoryFilter(cat)}
                        className={cn(
                          'px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer',
                          serviceCategoryFilter === cat
                            ? 'bg-[#0B4F9E] text-white'
                            : 'bg-[#131d31] text-slate-400 hover:text-white border border-[#21355a]'
                        )}
                      >
                        {cat === 'all' ? 'All Services' : cat}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {servicesList
                      .filter((s) => serviceCategoryFilter === 'all' || s.categoryEn === serviceCategoryFilter)
                      .map((srv) => {
                        const isEditing = editingServiceId === srv.id

                        return (
                          <div key={srv.id} className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-2.5 flex flex-col justify-between">
                            {isEditing ? (
                              <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                  <strong className="text-xs text-sky-400 font-bold uppercase">Editing Service</strong>
                                  <button
                                    type="button"
                                    onClick={() => setEditingServiceId(null)}
                                    className="text-xs text-slate-400 hover:text-white"
                                  >
                                    ✕ Done
                                  </button>
                                </div>
                                <div>
                                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Name (EN)</label>
                                  <input
                                    type="text"
                                    value={srv.nameEn}
                                    onChange={(e) => {
                                      const val = e.target.value
                                      setServicesList((prev) =>
                                        prev.map((s) => (s.id === srv.id ? { ...s, nameEn: val } : s))
                                      )
                                      saveToLocalStorage()
                                    }}
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-white font-bold"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Description</label>
                                  <textarea
                                    rows={2}
                                    value={srv.plainDescriptionEn}
                                    onChange={(e) => {
                                      const val = e.target.value
                                      setServicesList((prev) =>
                                        prev.map((s) => (s.id === srv.id ? { ...s, plainDescriptionEn: val } : s))
                                      )
                                      saveToLocalStorage()
                                    }}
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-slate-200"
                                  />
                                </div>
                              </div>
                            ) : (
                              <div>
                                <div className="flex items-start justify-between">
                                  <div>
                                    <h3 className="text-sm font-extrabold text-white">{srv.nameEn}</h3>
                                    <span className="text-xs text-sky-400 font-urdu">{srv.nameUr}</span>
                                  </div>
                                  {srv.is247 || srv.categoryEn === 'Acute Critical Care' ? (
                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                                      24/7 Service
                                    </span>
                                  ) : (
                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#131d31] text-slate-300 border border-[#21355a]">
                                      {srv.categoryEn}
                                    </span>
                                  )}
                                </div>

                                <p className="text-xs text-slate-300 leading-relaxed mt-2">{srv.plainDescriptionEn}</p>
                              </div>
                            )}

                            <div className="text-[11px] text-slate-500 pt-2 border-t border-[#1b2b48] flex items-center justify-between">
                              <button
                                type="button"
                                onClick={() => setEditingServiceId(isEditing ? null : srv.id)}
                                className="text-sky-400 hover:text-white font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="h-3 w-3" />
                                <span>{isEditing ? 'Close' : 'Edit'}</span>
                              </button>
                              <Link href={`/services/${srv.slug}`} target="_blank" className="text-sky-400 hover:underline flex items-center gap-1 font-bold">
                                <span>View Public Page</span>
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                            </div>
                          </div>
                        )
                      })}
                  </div>
                </div>
              )}

              {/* ═══════════════════════════════════════════════════════════ */}
              {/* TAB 5: EMERGENCY MANAGEMENT (BLOCKS R-5, R-6, R-10)         */}
              {/* ═══════════════════════════════════════════════════════════ */}
              {activeTab === 'emergency' && (
                <div className="w-full max-w-[1550px] space-y-8 pb-16">
                  <div className="flex items-center justify-between border-b border-[#1b2b48] pb-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-rose-500" />
                        <span>24/7 Emergency Management (Blocks R-5, R-6, R-10)</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Dedicated emergency hotlines, alert tickers, and specialized resuscitation blocks.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveSection('Emergency Setup')}
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <Save className="h-4 w-4" />
                      <span>Save Emergency</span>
                    </button>
                  </div>

                  {/* Hotlines */}
                  <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400 block">
                      Dedicated 24/7 Emergency Hotlines & Ticker
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Primary Emergency Hotline (Dialable)
                        </label>
                        <input
                          type="text"
                          value={emergencyPhone}
                          onChange={(e) => {
                            setEmergencyPhone(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono font-bold text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Secondary Emergency Landline
                        </label>
                        <input
                          type="text"
                          value={emergencyLandline}
                          onChange={(e) => {
                            setEmergencyLandline(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono font-bold text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Ambulance Dispatch Hotline
                        </label>
                        <input
                          type="text"
                          value={ambulanceHotline}
                          onChange={(e) => {
                            setAmbulanceHotline(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono font-bold text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#1b2b48] space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="emergencyBanner"
                          checked={emergencyBannerActive}
                          onChange={(e) => {
                            setEmergencyBannerActive(e.target.checked)
                            saveToLocalStorage()
                          }}
                          className="rounded accent-rose-600"
                        />
                        <label htmlFor="emergencyBanner" className="text-xs font-bold text-white cursor-pointer">
                          Display Site-Wide Red Emergency Advisory Banner
                        </label>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <input
                          type="text"
                          value={emergencyBannerTextEn}
                          onChange={(e) => {
                            setEmergencyBannerTextEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          placeholder="Emergency banner text (EN)"
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200"
                        />
                        <input
                          type="text"
                          dir="rtl"
                          value={emergencyBannerTextUr}
                          onChange={(e) => {
                            setEmergencyBannerTextUr(e.target.value)
                            saveToLocalStorage()
                          }}
                          placeholder="ایمرجنسی بینر متن (اردو)"
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200 font-urdu"
                        />
                      </div>
                    </div>
                  </div>

                  {/* The 3 Official Emergency Blocks (R-5, R-6, R-10) with Inline Edit */}
                  <div className="space-y-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                      Designated Emergency Triage Blocks
                    </span>

                    <div className="grid grid-cols-1 gap-4">
                      {/* Block R-5 */}
                      <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] hover:border-rose-500/40 transition-colors space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="px-2.5 py-1 rounded-xl text-xs font-black bg-rose-500/20 text-rose-300 border border-rose-500/40">
                              Block R-5
                            </span>
                            <input
                              type="text"
                              value={blockR5TitleEn}
                              onChange={(e) => {
                                setBlockR5TitleEn(e.target.value)
                                saveToLocalStorage()
                              }}
                              className="bg-transparent font-extrabold text-white text-sm border-b border-[#21355a] focus:outline-none"
                            />
                          </div>
                          <input
                            type="text"
                            dir="rtl"
                            value={blockR5TitleUr}
                            onChange={(e) => {
                              setBlockR5TitleUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="bg-transparent text-xs text-rose-400 font-urdu border-b border-[#21355a] focus:outline-none text-right"
                          />
                        </div>

                        <textarea
                          rows={2}
                          value={blockR5DescEn}
                          onChange={(e) => {
                            setBlockR5DescEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-300"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#1b2b48] text-[11px] text-slate-400">
                          <div>
                            <span>Google Maps URL: </span>
                            <input
                              type="text"
                              value={blockR5MapsUrl}
                              onChange={(e) => {
                                setBlockR5MapsUrl(e.target.value)
                                saveToLocalStorage()
                              }}
                              className="w-full px-2 py-1 rounded bg-[#131d31] border border-[#21355a] font-mono text-sky-400 text-xs"
                            />
                          </div>
                          <div className="text-right flex items-end justify-end">
                            <a
                              href={blockR5MapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sky-400 hover:underline inline-flex items-center gap-1 font-bold"
                            >
                              <Navigation className="h-3 w-3" />
                              <span>Test Maps Link</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                      </div>

                      {/* Block R-6 */}
                      <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] hover:border-rose-500/40 transition-colors space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="px-2.5 py-1 rounded-xl text-xs font-black bg-rose-500/20 text-rose-300 border border-rose-500/40">
                              Block R-6
                            </span>
                            <input
                              type="text"
                              value={blockR6TitleEn}
                              onChange={(e) => {
                                setBlockR6TitleEn(e.target.value)
                                saveToLocalStorage()
                              }}
                              className="bg-transparent font-extrabold text-white text-sm border-b border-[#21355a] focus:outline-none"
                            />
                          </div>
                          <input
                            type="text"
                            dir="rtl"
                            value={blockR6TitleUr}
                            onChange={(e) => {
                              setBlockR6TitleUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="bg-transparent text-xs text-rose-400 font-urdu border-b border-[#21355a] focus:outline-none text-right"
                          />
                        </div>

                        <textarea
                          rows={2}
                          value={blockR6DescEn}
                          onChange={(e) => {
                            setBlockR6DescEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-300"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#1b2b48] text-[11px] text-slate-400">
                          <div>
                            <span>Google Maps URL: </span>
                            <input
                              type="text"
                              value={blockR6MapsUrl}
                              onChange={(e) => {
                                setBlockR6MapsUrl(e.target.value)
                                saveToLocalStorage()
                              }}
                              className="w-full px-2 py-1 rounded bg-[#131d31] border border-[#21355a] font-mono text-sky-400 text-xs"
                            />
                          </div>
                          <div className="text-right flex items-end justify-end">
                            <a
                              href={blockR6MapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sky-400 hover:underline inline-flex items-center gap-1 font-bold"
                            >
                              <Navigation className="h-3 w-3" />
                              <span>Test Maps Link</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                      </div>

                      {/* Block R-10 */}
                      <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] hover:border-rose-500/40 transition-colors space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="px-2.5 py-1 rounded-xl text-xs font-black bg-rose-500/20 text-rose-300 border border-rose-500/40">
                              Block R-10
                            </span>
                            <input
                              type="text"
                              value={blockR10TitleEn}
                              onChange={(e) => {
                                setBlockR10TitleEn(e.target.value)
                                saveToLocalStorage()
                              }}
                              className="bg-transparent font-extrabold text-white text-sm border-b border-[#21355a] focus:outline-none"
                            />
                          </div>
                          <input
                            type="text"
                            dir="rtl"
                            value={blockR10TitleUr}
                            onChange={(e) => {
                              setBlockR10TitleUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="bg-transparent text-xs text-rose-400 font-urdu border-b border-[#21355a] focus:outline-none text-right"
                          />
                        </div>

                        <textarea
                          rows={2}
                          value={blockR10DescEn}
                          onChange={(e) => {
                            setBlockR10DescEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-300"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#1b2b48] text-[11px] text-slate-400">
                          <div>
                            <span>Google Maps URL: </span>
                            <input
                              type="text"
                              value={blockR10MapsUrl}
                              onChange={(e) => {
                                setBlockR10MapsUrl(e.target.value)
                                saveToLocalStorage()
                              }}
                              className="w-full px-2 py-1 rounded bg-[#131d31] border border-[#21355a] font-mono text-sky-400 text-xs"
                            />
                          </div>
                          <div className="text-right flex items-end justify-end">
                            <a
                              href={blockR10MapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sky-400 hover:underline inline-flex items-center gap-1 font-bold"
                            >
                              <Navigation className="h-3 w-3" />
                              <span>Test Maps Link</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ═══════════════════════════════════════════════════════════ */}
              {/* TAB 6: FACILITIES & HIERARCHY (BLOCKS R-1 TO R-11)          */}
              {/* ═══════════════════════════════════════════════════════════ */}
              {activeTab === 'facilities' && (
                <div className="w-full max-w-[1550px] space-y-8 pb-16">
                  <div className="flex flex-wrap items-center justify-between border-b border-[#1b2b48] pb-4 gap-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <FolderTree className="h-5 w-5 text-sky-400" />
                        <span>Campus Facilities & Blocks Directory ({campusBlocksList.length} Blocks)</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Synchronized with <code>src/lib/data/locations.ts</code>. Click <strong>Edit</strong> on any block to modify details or maps links.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveSection('Campus Facilities')}
                        disabled={saving}
                        className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-[#093e7d] text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md"
                      >
                        <Save className="h-4 w-4" />
                        <span>Save Facilities</span>
                      </button>
                      <Link
                        href="/locations"
                        target="_blank"
                        className="px-3.5 py-2 rounded-xl border border-[#21355a] bg-[#131d31] hover:bg-[#1b2b48] text-xs font-bold text-slate-300 flex items-center gap-2"
                      >
                        <span>View Locations</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Main Flagship Campus */}
                  <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Building className="h-5 w-5 text-sky-400" />
                        <div>
                          <h3 className="text-sm font-extrabold text-white">{MAIN_HOSPITAL_FACILITY.nameEn}</h3>
                          <span className="text-xs text-sky-400 font-urdu">{MAIN_HOSPITAL_FACILITY.nameUr}</span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-[#0B4F9E]/30 text-sky-300 border border-sky-400/30">
                        Flagship 250-Bed Campus
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{MAIN_HOSPITAL_FACILITY.descEn}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#1b2b48] text-[11px] text-slate-400">
                      <div>
                        <span>Address: </span>
                        <strong className="text-slate-200">{MAIN_HOSPITAL_FACILITY.addressEn}</strong>
                      </div>
                      <div>
                        <span>Hotline: </span>
                        <strong className="text-emerald-400">{MAIN_HOSPITAL_FACILITY.phone}</strong>
                      </div>
                      <div className="text-right">
                        <a
                          href={MAIN_HOSPITAL_FACILITY.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-400 hover:underline inline-flex items-center gap-1 font-bold"
                        >
                          <Navigation className="h-3 w-3" />
                          <span>Main Entrance Map</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* All Campus Blocks R-1 to R-11 */}
                  <div className="space-y-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                      Campus Blocks & Wayfinding Directory
                    </span>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {campusBlocksList.map((blk) => {
                        const isEditing = editingBlockId === blk.id

                        return (
                          <div
                            key={blk.id}
                            className="p-4 rounded-xl bg-[#0c1424] border border-[#1b2b48] space-y-2 flex flex-col justify-between"
                          >
                            {isEditing ? (
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-sky-400">Edit Block {blk.code}</span>
                                  <button
                                    type="button"
                                    onClick={() => setEditingBlockId(null)}
                                    className="text-xs text-slate-400 hover:text-white"
                                  >
                                    ✕ Done
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  value={blk.nameEn}
                                  onChange={(e) => {
                                    const val = e.target.value
                                    setCampusBlocksList((prev) =>
                                      prev.map((b) => (b.id === blk.id ? { ...b, nameEn: val } : b))
                                    )
                                    saveToLocalStorage()
                                  }}
                                  className="w-full px-2 py-1 rounded bg-[#131d31] border border-[#21355a] text-xs text-white font-bold"
                                />
                                <textarea
                                  rows={2}
                                  value={blk.descEn}
                                  onChange={(e) => {
                                    const val = e.target.value
                                    setCampusBlocksList((prev) =>
                                      prev.map((b) => (b.id === blk.id ? { ...b, descEn: val } : b))
                                    )
                                    saveToLocalStorage()
                                  }}
                                  className="w-full px-2 py-1 rounded bg-[#131d31] border border-[#21355a] text-xs text-slate-200"
                                />
                                <StudioImageEditor
                                  value={(blk as any).image || (blk as any).photo || null}
                                  onChange={(newUrl) => {
                                    setCampusBlocksList((prev) =>
                                      prev.map((b) => (b.id === blk.id ? { ...b, image: newUrl } : b))
                                    )
                                    saveToLocalStorage()
                                  }}
                                  label={`Block ${blk.code} Facility Photo`}
                                  aspect="wide"
                                />
                              </div>
                            ) : (
                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <span className="px-2 py-0.5 rounded-lg text-xs font-black bg-[#131d31] text-sky-300 border border-[#21355a]">
                                    Block {blk.code}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-semibold">{blk.categoryEn}</span>
                                </div>
                                <h4 className="text-xs font-extrabold text-white">{blk.nameEn}</h4>
                                <span className="text-[11px] text-sky-400 font-urdu block">{blk.nameUr}</span>
                                <p className="text-[11px] text-slate-400 leading-relaxed mt-1">{blk.descEn}</p>
                              </div>
                            )}

                            <div className="pt-2 border-t border-[#1b2b48] flex items-center justify-between text-[11px]">
                              <button
                                type="button"
                                onClick={() => setEditingBlockId(isEditing ? null : blk.id)}
                                className="text-sky-400 hover:text-white font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="h-3 w-3" />
                                <span>{isEditing ? 'Close' : 'Edit'}</span>
                              </button>
                              {blk.isConfirmed && blk.mapsUrl ? (
                                <a
                                  href={blk.mapsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sky-400 hover:underline inline-flex items-center gap-1 font-bold shrink-0"
                                >
                                  <span>Map</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : (
                                <span className="text-amber-400 text-[10px] font-medium">To be confirmed</span>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ═══════════════════════════════════════════════════════════ */}
              {/* TAB 7: LAB REPORTS & EXTERNAL LINKS                         */}
              {/* ═══════════════════════════════════════════════════════════ */}
              {activeTab === 'external_links' && (
                <div className="w-full max-w-[1550px] space-y-8 pb-16">
                  <div className="flex items-center justify-between border-b border-[#1b2b48] pb-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <FileSpreadsheet className="h-5 w-5 text-sky-400" />
                        <span>Laboratory Reports & External System Integrations</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Central registry for hospital portals. All external systems open strictly in new tabs with security rel attributes.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveSection('External Links')}
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-[#093e7d] text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <Save className="h-4 w-4" />
                      <span>Save External Links</span>
                    </button>
                  </div>

                  {/* HMIS Lab Report Portal */}
                  <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileSpreadsheet className="h-5 w-5 text-emerald-400" />
                        <h3 className="text-sm font-extrabold text-white">Official HMIS Online Lab Report Portal</h3>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        Active Hospital HMIS
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Direct destination for patients retrieving blood, radiology, and biopsy pathology reports via MR number or sample tracking ID.
                    </p>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-300">Official HMIS URL Endpoint</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="url"
                          value={hmisLabUrl}
                          onChange={(e) => {
                            setHmisLabUrl(e.target.value)
                            saveToLocalStorage()
                          }}
                          required
                          className="flex-1 px-3 py-2.5 rounded-xl border border-[#21355a] bg-[#131d31] font-mono text-xs text-sky-300 font-bold focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                        />
                        <a
                          href={hmisLabUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2.5 rounded-xl bg-[#1b2b48] hover:bg-[#253d66] text-white text-xs font-bold transition-colors flex items-center gap-1.5"
                        >
                          <span>Test Live Portal</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Alkhidmat Donation Gateway */}
                  <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <HeartHandshake className="h-5 w-5 text-amber-400" />
                        <h3 className="text-sm font-extrabold text-white">Official Alkhidmat Foundation Donation Gateway</h3>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        Shariah-Compliant Zakat
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Official Alkhidmat Foundation gateway for healthcare subsidies, patient welfare fund contributions, and Sadqah.
                    </p>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-300">Donation Portal URL</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="url"
                          value={donationGatewayUrl}
                          onChange={(e) => {
                            setDonationGatewayUrl(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="flex-1 px-3 py-2.5 rounded-xl border border-[#21355a] bg-[#131d31] font-mono text-xs text-slate-200 font-bold focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                        />
                        <a
                          href={donationGatewayUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2.5 rounded-xl bg-[#1b2b48] hover:bg-[#253d66] text-white text-xs font-bold transition-colors flex items-center gap-1.5"
                        >
                          <span>Verify Gateway</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Official OPD Timings WhatsApp Channel */}
                  <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Phone className="h-5 w-5 text-emerald-400" />
                        <h3 className="text-sm font-extrabold text-white">Official OPD Timings WhatsApp Channel</h3>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        Doctor Roster Broadcast
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Broadcast channel displayed on unconfigured doctor cards for patients to check daily OPD timings and leave notices.
                    </p>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-300">WhatsApp Channel URL</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="url"
                          value={whatsappTimingsChannelUrl}
                          onChange={(e) => {
                            setWhatsappTimingsChannelUrl(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="flex-1 px-3 py-2.5 rounded-xl border border-[#21355a] bg-[#131d31] font-mono text-xs text-emerald-300 font-bold focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                        />
                        <a
                          href={whatsappTimingsChannelUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2.5 rounded-xl bg-[#1b2b48] hover:bg-[#253d66] text-white text-xs font-bold transition-colors flex items-center gap-1.5"
                        >
                          <span>Open Channel</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Official WhatsApp Patient Helpline */}
                  <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Phone className="h-5 w-5 text-emerald-400" />
                        <h3 className="text-sm font-extrabold text-white">Official WhatsApp Patient Assistance Helpline</h3>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-300">WhatsApp Helpline Link</label>
                      <input
                        type="url"
                        value={whatsappOfficialUrl}
                        onChange={(e) => {
                          setWhatsappOfficialUrl(e.target.value)
                          saveToLocalStorage()
                        }}
                        className="w-full px-3 py-2.5 rounded-xl border border-[#21355a] bg-[#131d31] font-mono text-xs text-slate-200 font-bold focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* ═══════════════════════════════════════════════════════════ */}
              {/* TAB 8: WEBSITE SETTINGS (NAVBAR, FOOTER, SEO, THEME)        */}
              {/* ═══════════════════════════════════════════════════════════ */}
              {activeTab === 'settings' && (
                <div className="w-full max-w-[1550px] space-y-8 pb-16">
                  <div className="flex items-center justify-between border-b border-[#1b2b48] pb-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <Settings className="h-5 w-5 text-sky-400" />
                        <span>Website Settings & Core Global Architecture</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Configure the site-wide Navbar, Footer architecture, hospital directory, theme policies, and global SEO metadata.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveSection('Website Settings')}
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-[#093e7d] text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <Save className="h-4 w-4" />
                      <span>Save All Settings</span>
                    </button>
                  </div>

                  {/* 8.1 Navbar & Header Architecture */}
                  <div id="sub-navbar" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 text-xs font-black">
                          8.1
                        </span>
                        <h3 className="text-sm font-extrabold text-white">Public Website Navbar & Header Architecture</h3>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#131d31] text-sky-400 border border-[#21355a]">
                        Mirrors Header.tsx
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-[#131d31] border border-[#21355a] space-y-3">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400 block">
                        Top Emergency Announcement Strip
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Emergency Hotline</label>
                          <input
                            type="text"
                            value={topBarPhone}
                            onChange={(e) => {
                              setTopBarPhone(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs font-mono font-bold text-rose-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Emergency Badge (EN)</label>
                          <input
                            type="text"
                            value={topBarEmergencyBadgeEn}
                            onChange={(e) => {
                              setTopBarEmergencyBadgeEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Zakat Badge (EN)</label>
                          <input
                            type="text"
                            value={topBarZakatBadgeEn}
                            onChange={(e) => {
                              setTopBarZakatBadgeEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-1.5 rounded-lg bg-[#0c1424] border border-[#21355a] text-xs text-white"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 8.2 Footer Architecture */}
                  <div id="sub-footer" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 text-xs font-black">
                          8.2
                        </span>
                        <h3 className="text-sm font-extrabold text-white">Public Website Footer Architecture</h3>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#131d31] text-sky-400 border border-[#21355a]">
                        Mirrors Footer.tsx
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Footer Mission Statement</label>
                        <textarea
                          rows={2}
                          value={footerMissionEn}
                          onChange={(e) => {
                            setFooterMissionEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Footer Vision Statement</label>
                        <textarea
                          rows={2}
                          value={footerVisionEn}
                          onChange={(e) => {
                            setVisionEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 8.3 Contact & Reception Directory */}
                  <div id="sub-contact" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 text-xs font-black">
                        8.3
                      </span>
                      <h3 className="text-sm font-extrabold text-white">Public Contact, Reception & UAN Exchange</h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">Central UAN Exchange</label>
                        <input
                          type="text"
                          value={contactUan}
                          onChange={(e) => {
                            setContactUan(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs font-mono font-bold text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">Official Inquiry Email</label>
                        <input
                          type="email"
                          value={contactEmail}
                          onChange={(e) => {
                            setContactEmail(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-sky-300"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">Reception Hours</label>
                        <input
                          type="text"
                          value={contactHoursEn}
                          onChange={(e) => {
                            setContactHoursEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-emerald-400 font-bold"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">Hospital Campus Address (English)</label>
                      <input
                        type="text"
                        value={contactAddressEn}
                        onChange={(e) => {
                          setContactAddressEn(e.target.value)
                          saveToLocalStorage()
                        }}
                        className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-white"
                      />
                    </div>
                  </div>

                  {/* 8.4 Regulatory & Accreditation */}
                  <div id="sub-regulatory" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 text-xs font-black">
                        8.4
                      </span>
                      <h3 className="text-sm font-extrabold text-white">Healthcare Commission Licensing & Accreditations</h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">PHC License Number</label>
                        <input
                          type="text"
                          value={phcLicenseNo}
                          onChange={(e) => {
                            setPhcLicenseNo(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs font-mono font-bold text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">PHC Regulatory Category</label>
                        <input
                          type="text"
                          value={phcLicenseCategory}
                          onChange={(e) => {
                            setPhcLicenseCategory(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-emerald-300"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 8.5 SEO & Metadata */}
                  <div id="sub-seo" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 text-xs font-black">
                        8.5
                      </span>
                      <h3 className="text-sm font-extrabold text-white">Global SEO & Canonical Base Configuration</h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Canonical Base URL</label>
                        <input
                          type="url"
                          value={canonicalBaseUrl}
                          onChange={(e) => {
                            setCanonicalBaseUrl(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono font-bold text-sky-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Meta Title Template</label>
                        <input
                          type="text"
                          value={seoTitleEn}
                          onChange={(e) => {
                            setSeoTitleEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Global Meta Description</label>
                      <textarea
                        rows={2}
                        value={seoDescEn}
                        onChange={(e) => {
                          setSeoDescEn(e.target.value)
                          saveToLocalStorage()
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200"
                      />
                    </div>
                  </div>

                  {/* 8.6 Official Social Channels */}
                  <div id="sub-social" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-lg bg-sky-500/20 text-sky-300 text-xs font-black">
                        8.6
                      </span>
                      <h3 className="text-sm font-extrabold text-white">Official Hospital Social Media Links</h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">Facebook Page</label>
                        <input
                          type="url"
                          value={socialFacebook}
                          onChange={(e) => {
                            setSocialFacebook(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-sky-400 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">YouTube Channel</label>
                        <input
                          type="url"
                          value={socialYoutube}
                          onChange={(e) => {
                            setSocialYoutube(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-rose-400 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">Instagram Profile</label>
                        <input
                          type="url"
                          value={socialInstagram}
                          onChange={(e) => {
                            setSocialInstagram(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-pink-400 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">LinkedIn Page</label>
                        <input
                          type="url"
                          value={socialLinkedin}
                          onChange={(e) => {
                            setSocialLinkedin(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#131d31] border border-[#21355a] text-xs text-sky-400 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ═══════════════════════════════════════════════════════════ */}
              {/* TAB 9: OTHER PUBLIC PAGES (ABOUT, MANAGEMENT, LICENSES)     */}
              {/* ═══════════════════════════════════════════════════════════ */}
              {activeTab === 'pages' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {/* Header */}
                  <div className="flex items-center justify-between border-b border-[#1b2b48] pb-4 flex-wrap gap-3">
                    <div>
                      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <BookOpen className="h-5 w-5 text-sky-400" />
                        <span>Public Pages & Dynamic Section Studio</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Build and order dynamic page sections for Careers and News, and configure copy across all hospital public pages.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveSection('Public Pages & Sections')}
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-[#093e7d] text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <Save className="h-4 w-4" />
                      <span>Save Pages & Sections</span>
                    </button>
                  </div>

                  {/* Sub-Tab Navigation Bar */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-[#17243B] scrollbar-thin">
                    {[
                      { id: 'careers', label: 'Careers (/career)', icon: Briefcase, count: careerSections.length },
                      { id: 'news', label: 'Newsroom (/news)', icon: Newspaper, count: newsSections.length },
                      { id: 'timings', label: 'OPD Timings (/doctor-timings)', icon: Clock },
                      { id: 'locations', label: 'Campus Blocks (/locations)', icon: MapPin },
                      { id: 'portal', label: 'Patient Portal (/portal)', icon: LayoutTemplate },
                      { id: 'appointments', label: 'Appointments (/appointments)', icon: Calendar },
                      { id: 'about', label: 'About Us (/about)', icon: Building },
                      { id: 'impact', label: 'Impact (/impact)', icon: Heart },
                      { id: 'licenses', label: 'Licenses (/licenses)', icon: Award },
                      { id: 'patientGuide', label: 'Patient Guide (/patient-guide)', icon: BookOpen },
                      { id: 'legal', label: 'Legal & Policies (/legal)', icon: Shield },
                      { id: 'contact', label: 'Helpline & Contact (/contact)', icon: Phone },
                      { id: 'donate', label: 'Donations (/donate)', icon: Heart },
                      { id: 'gallery', label: 'Gallery (/gallery)', icon: Camera },
                      { id: 'eservices', label: 'E-Services (/e-services)', icon: Activity },
                    ].map((tab) => {
                      const Icon = tab.icon
                      const isActive = publicPagesActiveSubTab === tab.id
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setPublicPagesActiveSubTab(tab.id as any)}
                          className={cn(
                            'px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer',
                            isActive
                              ? 'bg-[#0B4F9E] text-white shadow-md'
                              : 'bg-[#090F1C] text-slate-300 hover:text-white hover:bg-[#121B2F] border border-[#17243B]'
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{tab.label}</span>
                          {tab.count !== undefined && (
                            <span className={cn(
                              'px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold',
                              isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-sky-400'
                            )}>
                              {tab.count}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>

                  {/* SUB-TAB 1: CAREERS PAGE DYNAMIC SECTIONS */}
                  {publicPagesActiveSubTab === 'careers' && renderCareersStudioContent()}

                  {/* SUB-TAB 2: NEWSROOM DYNAMIC SECTIONS */}
                  {publicPagesActiveSubTab === 'news' && renderNewsStudioContent()}

                  {/* SUB-TAB: DOCTOR OPD TIMINGS DIRECTORY (/doctor-timings) */}
                  {publicPagesActiveSubTab === 'timings' && (
                    <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] space-y-4">
                      <div className="flex items-center justify-between border-b border-[#17243B] pb-3 flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <Clock className="h-5 w-5 text-sky-400" />
                          <h3 className="text-sm font-extrabold text-white">
                            Doctor OPD Timings Directory & Consultation Hours (/doctor-timings)
                          </h3>
                        </div>
                        <Link
                          href="/doctor-timings"
                          target="_blank"
                          className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#060A14] text-xs font-semibold text-sky-400 hover:text-white flex items-center gap-1.5"
                        >
                          <span>View Live</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            OPD Schedule Notice Header (English)
                          </label>
                          <textarea
                            rows={2}
                            value={timingsHeaderNoteEn}
                            onChange={(e) => {
                              setTimingsHeaderNoteEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">
                            او پی ڈی شیڈول ہیڈر نوٹ (اردو)
                          </label>
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={timingsHeaderNoteUr}
                            onChange={(e) => {
                              setTimingsHeaderNoteUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white font-urdu"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            Sunday & Holiday OPD Notice (English)
                          </label>
                          <textarea
                            rows={2}
                            value={timingsSundayNoticeEn}
                            onChange={(e) => {
                              setTimingsSundayNoticeEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">
                            اتوار اور تعطیلات او پی ڈی نوٹ (اردو)
                          </label>
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={timingsSundayNoticeUr}
                            onChange={(e) => {
                              setTimingsSundayNoticeUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white font-urdu"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            Official WhatsApp Daily Roster Channel URL
                          </label>
                          <input
                            type="text"
                            value={whatsappTimingsChannelUrl}
                            onChange={(e) => {
                              setWhatsappTimingsChannelUrl(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs font-mono text-emerald-400"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB: CAMPUS BLOCKS & WAYFINDING (/locations) */}
                  {publicPagesActiveSubTab === 'locations' && (
                    <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] space-y-4">
                      <div className="flex items-center justify-between border-b border-[#17243B] pb-3 flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-5 w-5 text-amber-400" />
                          <h3 className="text-sm font-extrabold text-white">
                            Campus Blocks & Wayfinding Directory (/locations)
                          </h3>
                        </div>
                        <Link
                          href="/locations"
                          target="_blank"
                          className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#060A14] text-xs font-semibold text-sky-400 hover:text-white flex items-center gap-1.5"
                        >
                          <span>View Live</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="p-3 rounded-xl bg-[#060A14] border border-[#17243B] space-y-2">
                          <strong className="text-xs text-rose-400 block font-bold">Block R-5: Emergency & Triage</strong>
                          <label className="block text-[11px] text-slate-400">Display Label</label>
                          <input
                            type="text"
                            value={blockR5TitleEn}
                            onChange={(e) => {
                              setBlockR5TitleEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#0c1424] text-xs text-white font-bold"
                          />
                          <label className="block text-[11px] text-slate-400">Google Maps Navigation Link</label>
                          <input
                            type="text"
                            value={blockR5MapsUrl}
                            onChange={(e) => {
                              setBlockR5MapsUrl(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#0c1424] text-xs font-mono text-sky-300"
                          />
                        </div>

                        <div className="p-3 rounded-xl bg-[#060A14] border border-[#17243B] space-y-2">
                          <strong className="text-xs text-sky-400 block font-bold">Block R-6: OPD & Diagnostic Center</strong>
                          <label className="block text-[11px] text-slate-400">Display Label</label>
                          <input
                            type="text"
                            value={blockR6TitleEn}
                            onChange={(e) => {
                              setBlockR6TitleEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#0c1424] text-xs text-white font-bold"
                          />
                          <label className="block text-[11px] text-slate-400">Google Maps Navigation Link</label>
                          <input
                            type="text"
                            value={blockR6MapsUrl}
                            onChange={(e) => {
                              setBlockR6MapsUrl(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#0c1424] text-xs font-mono text-sky-300"
                          />
                        </div>

                        <div className="p-3 rounded-xl bg-[#060A14] border border-[#17243B] space-y-2">
                          <strong className="text-xs text-emerald-400 block font-bold">Block R-10: Inpatient Wards & Surgery</strong>
                          <label className="block text-[11px] text-slate-400">Display Label</label>
                          <input
                            type="text"
                            value={blockR10TitleEn}
                            onChange={(e) => {
                              setBlockR10TitleEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#0c1424] text-xs text-white font-bold"
                          />
                          <label className="block text-[11px] text-slate-400">Google Maps Navigation Link</label>
                          <input
                            type="text"
                            value={blockR10MapsUrl}
                            onChange={(e) => {
                              setBlockR10MapsUrl(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#0c1424] text-xs font-mono text-sky-300"
                          />
                        </div>

                        <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                          <div>
                            <label className="block text-xs font-semibold text-slate-300 mb-1">
                              Wayfinding Instructions (English)
                            </label>
                            <textarea
                              rows={2}
                              value={locationsWayfindingEn}
                              onChange={(e) => {
                                setLocationsWayfindingEn(e.target.value)
                                saveToLocalStorage()
                              }}
                              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">
                              راستہ شناسی ہدایات (اردو)
                            </label>
                            <textarea
                              rows={2}
                              dir="rtl"
                              value={locationsWayfindingUr}
                              onChange={(e) => {
                                setLocationsWayfindingUr(e.target.value)
                                saveToLocalStorage()
                              }}
                              className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white font-urdu"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB: PATIENT DIGITAL PORTAL (/portal) */}
                  {publicPagesActiveSubTab === 'portal' && (
                    <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] space-y-4">
                      <div className="flex items-center justify-between border-b border-[#17243B] pb-3 flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <LayoutTemplate className="h-5 w-5 text-sky-400" />
                          <h3 className="text-sm font-extrabold text-white">
                            Patient Digital Portal & Electronic Lab Access (/portal)
                          </h3>
                        </div>
                        <Link
                          href="/portal"
                          target="_blank"
                          className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#060A14] text-xs font-semibold text-sky-400 hover:text-white flex items-center gap-1.5"
                        >
                          <span>View Live</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            Portal Onboarding Notice (English)
                          </label>
                          <textarea
                            rows={3}
                            value={portalLoginNoticeEn}
                            onChange={(e) => {
                              setPortalLoginNoticeEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">
                            پورٹل رہنمائی و تعارف (اردو)
                          </label>
                          <textarea
                            rows={3}
                            dir="rtl"
                            value={portalLoginNoticeUr}
                            onChange={(e) => {
                              setPortalLoginNoticeUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs text-white font-urdu"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            Official HMIS Pathology Reports Search URL
                          </label>
                          <input
                            type="text"
                            value={portalHmisUrl}
                            onChange={(e) => {
                              setPortalHmisUrl(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#060A14] text-xs font-mono font-bold text-sky-400"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB: APPOINTMENTS (/appointments) */}
                  {publicPagesActiveSubTab === 'appointments' && (
                    <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#17243B] space-y-4">
                      <div className="flex items-center justify-between border-b border-[#17243B] pb-3 flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-5 w-5 text-sky-400" />
                          <h3 className="text-sm font-extrabold text-white">
                            Online Appointments Booking Guidelines (/appointments)
                          </h3>
                        </div>
                        <Link
                          href="/appointments"
                          target="_blank"
                          className="px-3 py-1.5 rounded-xl border border-[#1b2b48] bg-[#060A14] text-xs font-semibold text-sky-400 hover:text-white flex items-center gap-1.5"
                        >
                          <span>View Live</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#070B13] border border-[#1E2E4A]">
                        <div className="text-xs text-slate-300">
                          All appointment booking toggles, pause mode, receipt branding, hero copy, steps, departments, timings, policies, and backups now live together in the dedicated full studio.
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('appointments')}
                          className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <span>Open Full Appointments Studio (Tab 18)</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 3: ABOUT US (/about) */}
                  {publicPagesActiveSubTab === 'about' && (
                    <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Building className="h-5 w-5 text-sky-400" />
                          <h3 className="text-sm font-extrabold text-white">About Page Overview (/about)</h3>
                        </div>
                        <Link href="/about" target="_blank" className="text-sky-400 text-xs font-bold hover:underline flex items-center gap-1">
                          <span>View Live</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">About Intro (EN)</label>
                          <textarea
                            rows={3}
                            value={aboutIntroEn}
                            onChange={(e) => {
                              setAboutIntroEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">ہسپتال تعارف (اردو)</label>
                          <textarea
                            rows={3}
                            dir="rtl"
                            value={aboutIntroUr}
                            onChange={(e) => {
                              setAboutIntroUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Hospital Mission Statement (EN)</label>
                          <textarea
                            rows={2}
                            value={aboutMissionEn}
                            onChange={(e) => {
                              setAboutMissionEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">مشن (اردو)</label>
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={aboutMissionUr}
                            onChange={(e) => {
                              setAboutMissionUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Hospital Vision Statement (EN)</label>
                          <textarea
                            rows={2}
                            value={aboutVisionEn}
                            onChange={(e) => {
                              setAboutVisionEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">ویژن (اردو)</label>
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={aboutVisionUr}
                            onChange={(e) => {
                              setAboutVisionUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 4: HUMANITARIAN IMPACT (/impact) */}
                  {publicPagesActiveSubTab === 'impact' && (
                    <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Heart className="h-5 w-5 text-rose-400" />
                          <h3 className="text-sm font-extrabold text-white">20 Years Humanitarian Impact (/impact)</h3>
                        </div>
                        <Link href="/impact" target="_blank" className="text-sky-400 text-xs font-bold hover:underline flex items-center gap-1">
                          <span>View Live</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Impact Milestones Summary (EN)</label>
                          <textarea
                            rows={2}
                            value={impactSummaryEn}
                            onChange={(e) => {
                              setImpactSummaryEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">فلاحی کارکردگی کا خلاصہ (اردو)</label>
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={impactSummaryUr}
                            onChange={(e) => {
                              setImpactSummaryUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Zakat Fund Beneficiaries (EN)</label>
                          <input
                            type="text"
                            value={impactZakatBeneficiariesEn}
                            onChange={(e) => {
                              setImpactZakatBeneficiariesEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">زکوٰۃ فنڈ کے مستفیدین (اردو)</label>
                          <input
                            type="text"
                            dir="rtl"
                            value={impactZakatBeneficiariesUr}
                            onChange={(e) => {
                              setImpactZakatBeneficiariesUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Annual Patients Treated Metric</label>
                          <input
                            type="text"
                            value={impactAnnualPatientsCount}
                            onChange={(e) => {
                              setImpactAnnualPatientsCount(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono font-bold text-emerald-400"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Annual Impact Audit Report (PDF URL)</label>
                          <input
                            type="text"
                            value={impactReportPdfUrl}
                            onChange={(e) => {
                              setImpactReportPdfUrl(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-sky-400"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 5: LICENSES & ACCREDITATIONS (/licenses) */}
                  {publicPagesActiveSubTab === 'licenses' && (
                    <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Award className="h-5 w-5 text-emerald-400" />
                          <h3 className="text-sm font-extrabold text-white">Licenses & Accreditations (/licenses)</h3>
                        </div>
                        <Link href="/licenses" target="_blank" className="text-sky-400 text-xs font-bold hover:underline flex items-center gap-1">
                          <span>View Live</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Punjab Healthcare Commission (PHC) License Summary</label>
                          <input
                            type="text"
                            value={licensesPhcEn}
                            onChange={(e) => {
                              setLicensesPhcEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">PNAC ISO 15189 Lab Accreditation (EN)</label>
                          <textarea
                            rows={2}
                            value={licensesPnacEn}
                            onChange={(e) => {
                              setLicensesPnacEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">پی این اے سی تصدیق (اردو)</label>
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={licensesPnacUr}
                            onChange={(e) => {
                              setLicensesPnacUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">PM&DC Verification Statement (EN)</label>
                          <textarea
                            rows={2}
                            value={licensesPmdcEn}
                            onChange={(e) => {
                              setLicensesPmdcEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">پی ایم ڈی سی تصدیق (اردو)</label>
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={licensesPmdcUr}
                            onChange={(e) => {
                              setLicensesPmdcUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 6: PATIENT INPATIENT GUIDE (/patient-guide) */}
                  {publicPagesActiveSubTab === 'patientGuide' && (
                    <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-5 w-5 text-sky-400" />
                          <h3 className="text-sm font-extrabold text-white">Patient Inpatient Guide & Visiting Rules (/patient-guide)</h3>
                        </div>
                        <Link href="/patient-guide" target="_blank" className="text-sky-400 text-xs font-bold hover:underline flex items-center gap-1">
                          <span>View Live</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Visiting Hours Notice (EN)</label>
                          <textarea
                            rows={2}
                            value={patientGuideVisitingEn}
                            onChange={(e) => {
                              setPatientGuideVisitingEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">ملاقات کے اوقات (اردو)</label>
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={patientGuideVisitingUr}
                            onChange={(e) => {
                              setPatientGuideVisitingUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Admission Protocol (EN)</label>
                          <textarea
                            rows={2}
                            value={patientGuideAdmissionEn}
                            onChange={(e) => {
                              setPatientGuideAdmissionEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">داخلے کا طریقہ کار (اردو)</label>
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={patientGuideAdmissionUr}
                            onChange={(e) => {
                              setPatientGuideAdmissionUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Discharge Protocol (EN)</label>
                          <textarea
                            rows={2}
                            value={patientGuideDischargeEn}
                            onChange={(e) => {
                              setPatientGuideDischargeEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">ڈسچارج کا طریقہ کار (اردو)</label>
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={patientGuideDischargeUr}
                            onChange={(e) => {
                              setPatientGuideDischargeUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 7: LEGAL, PRIVACY & PATIENT RIGHTS (/legal) */}
                  {publicPagesActiveSubTab === 'legal' && (
                    <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Shield className="h-5 w-5 text-sky-400" />
                          <h3 className="text-sm font-extrabold text-white">Legal, Medical Ethics & Patient Rights Policies (/legal)</h3>
                        </div>
                        <Link href="/legal" target="_blank" className="text-sky-400 text-xs font-bold hover:underline flex items-center gap-1">
                          <span>View Live</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Privacy Policy Notice (EN)</label>
                          <textarea
                            rows={2}
                            value={legalPrivacyPolicyEn}
                            onChange={(e) => {
                              setLegalPrivacyPolicyEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">پرائیویسی پالیسی (اردو)</label>
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={legalPrivacyPolicyUr}
                            onChange={(e) => {
                              setLegalPrivacyPolicyUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200 font-urdu"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Terms of Service (EN)</label>
                          <textarea
                            rows={2}
                            value={legalTermsEn}
                            onChange={(e) => {
                              setLegalTermsEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">شرائط و ضوابط (اردو)</label>
                          <textarea
                            rows={2}
                            dir="rtl"
                            value={legalTermsUr}
                            onChange={(e) => {
                              setLegalTermsUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200 font-urdu"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Patient Rights Charter</label>
                          <textarea
                            rows={2}
                            value={patientRightsCharterEn}
                            onChange={(e) => {
                              setPatientRightsCharterEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Medical Disclaimer</label>
                          <textarea
                            rows={2}
                            value={disclaimerNoticeEn}
                            onChange={(e) => {
                              setDisclaimerNoticeEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 8: CONTACT & HELPLINE (/contact) */}
                  {publicPagesActiveSubTab === 'contact' && (
                    <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#152033] space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Phone className="h-5 w-5 text-emerald-400" />
                          <h3 className="text-sm font-extrabold text-white">Contact & Emergency Helpline Page (/contact)</h3>
                        </div>
                        <Link href="/contact" target="_blank" className="text-sky-400 text-xs font-bold hover:underline flex items-center gap-1">
                          <span>View Live</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Emergency 24/7 Hotline</label>
                          <input
                            type="text"
                            value={contactEmergencyPhone}
                            onChange={(e) => {
                              setContactEmergencyPhone(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs font-mono font-bold text-rose-400"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Hospital UAN Direct</label>
                          <input
                            type="text"
                            value={contactUan}
                            onChange={(e) => {
                              setContactUan(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs font-mono font-bold text-sky-400"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Reception Desk Landline</label>
                          <input
                            type="text"
                            value={contactReceptionPhone}
                            onChange={(e) => {
                              setContactReceptionPhone(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs font-mono font-bold text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Official WhatsApp Channel</label>
                          <input
                            type="text"
                            value={contactWhatsApp}
                            onChange={(e) => {
                              setContactWhatsApp(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs font-mono font-bold text-emerald-400"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Official Inquiries Email</label>
                          <input
                            type="text"
                            value={contactEmail}
                            onChange={(e) => {
                              setContactEmail(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs font-mono text-sky-300"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Google Maps Navigation Link</label>
                          <input
                            type="text"
                            value={contactGoogleMapsUrl}
                            onChange={(e) => {
                              setContactGoogleMapsUrl(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs font-mono text-sky-300"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 9: DONATIONS & ZAKAT BANKING (/donate) */}
                  {publicPagesActiveSubTab === 'donate' && (
                    <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#152033] space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Heart className="h-5 w-5 text-rose-400" />
                          <h3 className="text-sm font-extrabold text-white">Donation & Shariah Zakat Banking (/donate)</h3>
                        </div>
                        <Link href="/donate" target="_blank" className="text-sky-400 text-xs font-bold hover:underline flex items-center gap-1">
                          <span>View Live</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Account Title</label>
                          <input
                            type="text"
                            value={donateBankTitle}
                            onChange={(e) => {
                              setDonateBankTitle(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs font-bold text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Bank Name & Branch</label>
                          <input
                            type="text"
                            value={donateBankName}
                            onChange={(e) => {
                              setDonateBankName(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Account Number</label>
                          <input
                            type="text"
                            value={donateAccountNo}
                            onChange={(e) => {
                              setDonateAccountNo(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs font-mono font-bold text-amber-300"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">IBAN Number</label>
                          <input
                            type="text"
                            value={donateIban}
                            onChange={(e) => {
                              setDonateIban(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs font-mono font-bold text-emerald-300"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Shariah Zakat Policy Statement (EN)</label>
                          <textarea
                            rows={2}
                            value={donateZakatStatementEn}
                            onChange={(e) => {
                              setDonateZakatStatementEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs text-white"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 10: CLINICAL PHOTO GALLERY (/gallery) */}
                  {publicPagesActiveSubTab === 'gallery' && (
                    <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#152033] space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Camera className="h-5 w-5 text-amber-400" />
                          <h3 className="text-sm font-extrabold text-white">Clinical Photo Gallery Page (/gallery)</h3>
                        </div>
                        <Link href="/gallery" target="_blank" className="text-sky-400 text-xs font-bold hover:underline flex items-center gap-1">
                          <span>View Live</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Gallery Main Headline</label>
                          <input
                            type="text"
                            value={galleryTitleEn}
                            onChange={(e) => {
                              setGalleryTitleEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Patient Privacy Notice</label>
                          <input
                            type="text"
                            value={galleryNoticeEn}
                            onChange={(e) => {
                              setGalleryNoticeEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs text-white"
                          />
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#17243B] space-y-2">
                        <span className="text-[11px] font-bold text-sky-400 block">Featured Clinical Gallery Photos (Upload or Change):</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <StudioImageEditor
                            value="/media/gallery/raazi-operation-theatre-surgical-suite.webp"
                            onChange={() => saveToLocalStorage()}
                            label="Modular Operation Theatre & Laparoscopic Tower"
                            aspect="wide"
                          />
                          <StudioImageEditor
                            value="/media/gallery/raazi-neonatal-incubator-suite.webp"
                            onChange={() => saveToLocalStorage()}
                            label="Neonatal Intensive Care (NICU) Incubator Suite"
                            aspect="wide"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 11: E-SERVICES & HOME HEALTH (/e-services) */}
                  {publicPagesActiveSubTab === 'eservices' && (
                    <div className="p-5 rounded-2xl bg-[#090F1C] border border-[#152033] space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Activity className="h-5 w-5 text-sky-400" />
                          <h3 className="text-sm font-extrabold text-white">E-Services & Home Collection Page (/e-services)</h3>
                        </div>
                        <Link href="/e-services" target="_blank" className="text-sky-400 text-xs font-bold hover:underline flex items-center gap-1">
                          <span>View Live</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">E-Services Portal Summary (EN)</label>
                          <textarea
                            rows={3}
                            value={eservicesPortalEn}
                            onChange={(e) => {
                              setEservicesPortalEn(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1 font-urdu text-right">آن لائن سہولیات (اردو)</label>
                          <textarea
                            rows={3}
                            dir="rtl"
                            value={eservicesPortalUr}
                            onChange={(e) => {
                              setEservicesPortalUr(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs text-white font-urdu"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">Home Lab Sample Collection Helpline</label>
                          <input
                            type="text"
                            value={eservicesHomeCollectionPhone}
                            onChange={(e) => {
                              setEservicesHomeCollectionPhone(e.target.value)
                              saveToLocalStorage()
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-[#17243B] bg-[#060A14] text-xs font-mono font-bold text-emerald-400"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ═══════════════════════════════════════════════════════════ */}
              {/* TAB 6: CAREERS DYNAMIC PAGE STUDIO                          */}
              {/* ═══════════════════════════════════════════════════════════ */}
                            {/* ═══════════════════════════════════════════════════════════ */}
              {/* FIRST-CLASS TABS FOR ALL PUBLIC PAGES                        */}
              {/* ═══════════════════════════════════════════════════════════ */}
              {activeTab === 'about' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {renderAboutStudioContent()}
                </div>
              )}

              {activeTab === 'contact' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {renderContactStudioContent()}
                </div>
              )}

              {activeTab === 'donate' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {renderDonateStudioContent()}
                </div>
              )}

              {activeTab === 'patient_guide' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {renderPatientGuideStudioContent()}
                </div>
              )}

              {activeTab === 'impact' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {renderImpactStudioContent()}
                </div>
              )}

              {activeTab === 'licenses' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {renderLicensesStudioContent()}
                </div>
              )}

              {activeTab === 'locations' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {renderLocationsStudioContent()}
                </div>
              )}

              {activeTab === 'eservices' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {renderEServicesStudioContent()}
                </div>
              )}

              {activeTab === 'timings' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {renderTimingsStudioContent()}
                </div>
              )}

              {activeTab === 'appointments' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  <AppointmentsContentEditor
                    fields={{
                      appointmentHeroBreadcrumbEn,
                      appointmentHeroBreadcrumbUr,
                      appointmentHeroTitleEn,
                      appointmentHeroTitleUr,
                      appointmentHeroSubtitleEn,
                      appointmentHeroSubtitleUr,
                      appointmentHeroHoursEn,
                      appointmentHeroHoursUr,
                      appointmentHelpline,
                      appointmentWhatsApp,
                      appointmentPolicyEn,
                      appointmentPolicyUr,
                      appointmentArrivalNoteEn,
                      appointmentArrivalNoteUr,
                      appointmentGuidelinesTitleEn,
                      appointmentGuidelinesTitleUr,
                      appointmentGuidelinesBodyEn,
                      appointmentGuidelinesBodyUr,
                      appointmentSteps,
                      appointmentSpecialties,
                      appointmentTimings,
                    }}
                    onChange={(k, v) => {
                      switch (k) {
                        case 'appointmentHeroBreadcrumbEn': setAppointmentHeroBreadcrumbEn(v as string); break
                        case 'appointmentHeroBreadcrumbUr': setAppointmentHeroBreadcrumbUr(v as string); break
                        case 'appointmentHeroTitleEn': setAppointmentHeroTitleEn(v as string); break
                        case 'appointmentHeroTitleUr': setAppointmentHeroTitleUr(v as string); break
                        case 'appointmentHeroSubtitleEn': setAppointmentHeroSubtitleEn(v as string); break
                        case 'appointmentHeroSubtitleUr': setAppointmentHeroSubtitleUr(v as string); break
                        case 'appointmentHeroHoursEn': setAppointmentHeroHoursEn(v as string); break
                        case 'appointmentHeroHoursUr': setAppointmentHeroHoursUr(v as string); break
                        case 'appointmentHelpline': setAppointmentHelpline(v as string); break
                        case 'appointmentWhatsApp': setAppointmentWhatsApp(v as string); break
                        case 'appointmentPolicyEn': setAppointmentPolicyEn(v as string); break
                        case 'appointmentPolicyUr': setAppointmentPolicyUr(v as string); break
                        case 'appointmentArrivalNoteEn': setAppointmentArrivalNoteEn(v as string); break
                        case 'appointmentArrivalNoteUr': setAppointmentArrivalNoteUr(v as string); break
                        case 'appointmentGuidelinesTitleEn': setAppointmentGuidelinesTitleEn(v as string); break
                        case 'appointmentGuidelinesTitleUr': setAppointmentGuidelinesTitleUr(v as string); break
                        case 'appointmentGuidelinesBodyEn': setAppointmentGuidelinesBodyEn(v as string); break
                        case 'appointmentGuidelinesBodyUr': setAppointmentGuidelinesBodyUr(v as string); break
                        case 'appointmentSteps': setAppointmentSteps(v as ApptStepItem[]); break
                        case 'appointmentSpecialties': setAppointmentSpecialties(v as ApptSpecialtyItem[]); break
                        case 'appointmentTimings': setAppointmentTimings(v as ApptTimingRow[]); break
                      }
                      saveToLocalStorage()
                    }}
                    onSave={() => handleSaveSection('Appointments Studio')}
                    saving={saving}
                  />
                </div>
              )}

              {activeTab === 'staff_security' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  <div className="rounded-2xl bg-gradient-to-br from-[#12162E] via-[#0B1020] to-[#080C16] border border-indigo-500/25 p-5 sm:p-6 shadow-xl flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[10px] font-bold uppercase tracking-wider">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Tab 27 · Hierarchy, Permissions & Security</span>
                      </div>
                      <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                        Staff Accounts, Custom Role Hierarchies & Passwords
                      </h2>
                      <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
                        Manage your own password, add or deactivate staff accounts, reset passwords with instant session logout, and insert or adjust custom hierarchy ranks and permission toggles.
                      </p>
                    </div>
                  </div>
                  <StaffSecurityManager />
                </div>
              )}

              {activeTab === 'portal' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {renderPortalStudioContent()}
                </div>
              )}

              {activeTab === 'gallery' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {renderGalleryStudioContent()}
                </div>
              )}

              {activeTab === 'legal' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {renderLegalStudioContent()}
                </div>
              )}

              {activeTab === 'careers' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {renderCareersStudioContent()}
                </div>
              )}

              {/* ═══════════════════════════════════════════════════════════ */}
              {/* TAB 7: NEWS & ARTICLES DYNAMIC PAGE STUDIO                  */}
              {/* ═══════════════════════════════════════════════════════════ */}
              {activeTab === 'news' && (
                <div className="w-full max-w-[1550px] space-y-6 pb-16">
                  {renderNewsStudioContent()}
                </div>
              )}

              {/* ═══════════════════════════════════════════════════════════ */}
              {/* TAB 10: WEBSITE FOOTER ARCHITECTURE                         */}
              {/* ═══════════════════════════════════════════════════════════ */}
              {activeTab === 'footer' && (
                <div className="w-full max-w-[1550px] space-y-8 pb-16">
                  {/* Tab Header */}
                  <div className="flex items-center justify-between border-b border-[#1b2b48] pb-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <ShieldCheck className="h-5 w-5 text-sky-400" />
                        <span>Public Website Footer & Institutional Accreditations</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Controls global site-wide footer mission, emergency hotlines, PHC Category-1 compliance badges, and Shariah Zakat policies.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveSection('Website Footer')}
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-[#093e7d] text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      <span>Save Footer Configuration</span>
                    </button>
                  </div>

                  {/* Section 1: Mission & Vision */}
                  <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center justify-between border-b border-[#1b2b48] pb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                          1
                        </span>
                        <h3 className="text-sm font-extrabold text-white">Footer Mission & Vision Statements</h3>
                      </div>
                      <span className="text-[10px] text-slate-400">Rendered on every public page footer</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Mission Statement (English)
                        </label>
                        <textarea
                          rows={3}
                          value={footerMissionEn}
                          onChange={(e) => {
                            setFooterMissionEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          مشن بیان (اردو)
                        </label>
                        <textarea
                          rows={3}
                          dir="rtl"
                          value={footerMissionUr}
                          onChange={(e) => {
                            setFooterMissionUr(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200 font-urdu focus:outline-none focus:border-sky-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Contact & Emergency Directory */}
                  <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center justify-between border-b border-[#1b2b48] pb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                          2
                        </span>
                        <h3 className="text-sm font-extrabold text-white">Footer Contact, UAN & Emergency Hotlines</h3>
                      </div>
                      <span className="text-[10px] text-emerald-400 font-semibold">24/7 Telephone Integration</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                          Central UAN Exchange
                        </label>
                        <input
                          type="text"
                          value={contactUan}
                          onChange={(e) => {
                            setContactUan(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-xs font-mono font-bold text-white focus:outline-none focus:border-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                          Official Inquiry Email
                        </label>
                        <input
                          type="text"
                          value={contactEmail}
                          onChange={(e) => {
                            setContactEmail(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-xs text-white focus:outline-none focus:border-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                          Physical Hospital Campus Address
                        </label>
                        <input
                          type="text"
                          value={contactAddressEn}
                          onChange={(e) => {
                            setContactAddressEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#131d31] border border-[#21355a] text-xs text-white focus:outline-none focus:border-sky-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Regulatory Accreditations */}
                  <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center justify-between border-b border-[#1b2b48] pb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                          3
                        </span>
                        <h3 className="text-sm font-extrabold text-white">Regulatory Accreditations & Licenses</h3>
                      </div>
                      <span className="text-[10px] text-sky-400 font-bold">Punjab Healthcare Commission</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          PHC Category-1 Regular License Badge
                        </label>
                        <input
                          type="text"
                          value={licensesPhcEn}
                          onChange={(e) => {
                            setLicensesPhcEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Governance & Board Accreditation
                        </label>
                        <input
                          type="text"
                          value={managementBoardEn}
                          onChange={(e) => {
                            setManagementBoardEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 4: Public Links & Copyright */}
                  <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center justify-between border-b border-[#1b2b48] pb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                          4
                        </span>
                        <h3 className="text-sm font-extrabold text-white">Public Links, Zakat Assistance & Copyright</h3>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-[#131d31] border border-[#21355a] flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-white block">Official Alkhidmat Foundation Zakat Integration</span>
                        <span className="text-[11px] text-slate-400">Shariah-compliant Zakat fund donation link active on public footer</span>
                      </div>
                      <a
                        href="/donate"
                        target="_blank"
                        className="px-3 py-1.5 rounded-lg bg-emerald-600/30 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 text-xs font-bold transition-all"
                      >
                        Preview /donate
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {/* ═══════════════════════════════════════════════════════════════ */}
              {/* TAB 11: HOSPITAL MANAGEMENT & BOARD LEADERSHIP (/management)  */}
              {/* ═══════════════════════════════════════════════════════════════ */}
              {activeTab === 'management' && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  {/* Top Header Card */}
                  <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0d1829] to-[#0a1220] border border-[#1b2b48] shadow-xl flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0061af] to-sky-500 flex items-center justify-center text-white shadow-lg shadow-sky-900/40">
                        <UserCheck className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-black text-white">Hospital Management & Board Members</h2>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                            /management
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Configure executive governance, Board of Management leaders, and Management Committee members. Changes save to live database and revalidate instantly.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href="/management"
                        target="_blank"
                        className="px-3.5 py-2 rounded-xl border border-[#21355a] bg-[#131d31] hover:bg-[#1b2b48] text-sky-300 hover:text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>View Live Page</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleSaveSection('Hospital Management')}
                        disabled={saving}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white text-xs font-black shadow-lg shadow-emerald-950/40 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        <span>Save & Publish Live</span>
                      </button>
                    </div>
                  </div>

                  {/* Sub-Navigation Switcher */}
                  <div className="flex items-center gap-2 p-1.5 bg-[#09101d] border border-[#1b2b48] rounded-2xl flex-wrap">
                    <button
                      type="button"
                      onClick={() => setManagementSubTab('board')}
                      className={cn(
                        'px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer',
                        managementSubTab === 'board'
                          ? 'bg-[#0B4F9E] text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      )}
                    >
                      <Award className="w-4 h-4" />
                      <span>Executive Governance (Chairman & MS)</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-white/20 font-mono">
                        {managementData.boardLeaders.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setManagementSubTab('committee')}
                      className={cn(
                        'px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer',
                        managementSubTab === 'committee'
                          ? 'bg-[#0B4F9E] text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      )}
                    >
                      <Users className="w-4 h-4" />
                      <span>Management Committee Members</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-white/20 font-mono">
                        {managementData.managementCommittee.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setManagementSubTab('superintendents')}
                      className={cn(
                        'px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer',
                        managementSubTab === 'superintendents'
                          ? 'bg-[#0B4F9E] text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      )}
                    >
                      <Stethoscope className="w-4 h-4" />
                      <span>Deputy Medical Superintendents</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-white/20 font-mono">
                        {managementData.superintendents?.length || 0}
                      </span>
                    </button>
                  </div>

                  {/* SUB-TAB 1: BOARD LEADERS (Chairman & MS) */}
                  {managementSubTab === 'board' && (
                    <div className="space-y-6">
                      {managementData.boardLeaders.map((leader) => (
                        <div
                          key={leader.id}
                          className="p-6 rounded-3xl bg-[#0c1424] border border-[#1b2b48] space-y-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1b2b48] pb-4">
                            <div className="flex items-center gap-3">
                              <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#0061af]/20 text-sky-300 border border-[#0061af]/40">
                                {leader.titleEn}
                              </span>
                              <h3 className="text-base font-black text-white">{leader.name}</h3>
                              <span className="text-xs text-slate-400 font-urdu">{leader.nameUr}</span>
                            </div>
                            <span className="text-[11px] text-slate-400 font-mono">ID: {leader.id}</span>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* Photo Column */}
                            <div className="space-y-2">
                              <label className="block text-xs font-bold text-slate-300">Portrait Photo</label>
                              <StudioImageEditor
                                label="Official Portrait (WebP Recommended)"
                                aspect="card"
                                frameShape={leader.photoShape || 'square'}
                                onFrameShapeChange={(newShape) => updateBoardLeader(leader.id, 'photoShape', newShape)}
                                fallbackUrl={getCategoryDefaultAvatar({ category: 'management', name: leader.name })}
                                compact={false}
                                value={leader.photoUrl || null}
                                onChange={(url) => updateBoardLeader(leader.id, 'photoUrl', url || '')}
                              />
                            </div>

                            {/* Details Column */}
                            <div className="lg:col-span-2 space-y-4">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name (English)</label>
                                  <input
                                    type="text"
                                    value={leader.name}
                                    onChange={(e) => updateBoardLeader(leader.id, 'name', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name (Urdu)</label>
                                  <input
                                    type="text"
                                    value={leader.nameUr}
                                    dir="rtl"
                                    onChange={(e) => updateBoardLeader(leader.id, 'nameUr', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                  <label className="block text-xs font-semibold text-slate-300 mb-1">Title / Designation (EN)</label>
                                  <input
                                    type="text"
                                    value={leader.titleEn}
                                    onChange={(e) => updateBoardLeader(leader.id, 'titleEn', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-semibold text-slate-300 mb-1">Title / Designation (UR)</label>
                                  <input
                                    type="text"
                                    value={leader.titleUr}
                                    dir="rtl"
                                    onChange={(e) => updateBoardLeader(leader.id, 'titleUr', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-semibold text-slate-300 mb-1">Initials (Badge)</label>
                                  <input
                                    type="text"
                                    value={leader.initials || ''}
                                    onChange={(e) => updateBoardLeader(leader.id, 'initials', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-mono"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-semibold text-slate-300 mb-1">Role Description (English)</label>
                                  <input
                                    type="text"
                                    value={leader.roleDescriptionEn || ''}
                                    onChange={(e) => updateBoardLeader(leader.id, 'roleDescriptionEn', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-semibold text-slate-300 mb-1">Role Description (Urdu)</label>
                                  <input
                                    type="text"
                                    value={leader.roleDescriptionUr || ''}
                                    dir="rtl"
                                    onChange={(e) => updateBoardLeader(leader.id, 'roleDescriptionUr', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                                  />
                                </div>
                              </div>

                              {leader.credentialsEn !== undefined && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Clinical Credentials (EN)</label>
                                    <input
                                      type="text"
                                      value={leader.credentialsEn || ''}
                                      onChange={(e) => updateBoardLeader(leader.id, 'credentialsEn', e.target.value)}
                                      className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Clinical Credentials (UR)</label>
                                    <input
                                      type="text"
                                      value={leader.credentialsUr || ''}
                                      dir="rtl"
                                      onChange={(e) => updateBoardLeader(leader.id, 'credentialsUr', e.target.value)}
                                      className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                                    />
                                  </div>
                                </div>
                              )}

                              {leader.quranVerseEn !== undefined && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Quranic Verse Reference (EN)</label>
                                    <textarea
                                      rows={2}
                                      value={leader.quranVerseEn || ''}
                                      onChange={(e) => updateBoardLeader(leader.id, 'quranVerseEn', e.target.value)}
                                      className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Quranic Verse Reference (UR)</label>
                                    <textarea
                                      rows={2}
                                      dir="rtl"
                                      value={leader.quranVerseUr || ''}
                                      onChange={(e) => updateBoardLeader(leader.id, 'quranVerseUr', e.target.value)}
                                      className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu"
                                    />
                                  </div>
                                </div>
                              )}

                              {/* Official Messages */}
                              <div className="space-y-3 pt-2 border-t border-[#1b2b48]">
                                <span className="text-xs font-bold text-sky-400 block">Official Leadership Message</span>
                                <div>
                                  <label className="block text-xs font-semibold text-slate-300 mb-1">Message Body (English)</label>
                                  <textarea
                                    rows={5}
                                    value={leader.messageEn || ''}
                                    onChange={(e) => updateBoardLeader(leader.id, 'messageEn', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white leading-relaxed"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-semibold text-slate-300 mb-1">Message Body (Urdu)</label>
                                  <textarea
                                    rows={5}
                                    dir="rtl"
                                    value={leader.messageUr || ''}
                                    onChange={(e) => updateBoardLeader(leader.id, 'messageUr', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white font-urdu leading-relaxed"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* SUB-TAB 2: MANAGEMENT COMMITTEE MEMBERS */}
                  {managementSubTab === 'committee' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-xs text-slate-400">
                          {managementData.managementCommittee.length} Members in Committee · Click any image to upload or replace
                        </span>
                        <button
                          type="button"
                          onClick={addCommitteeMember}
                          className="px-3 py-1.5 rounded-xl bg-[#0061af] hover:bg-[#0074d3] text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add New Member</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {managementData.managementCommittee.map((member, idx) => (
                          <div
                            key={member.id || idx}
                            className="p-4 rounded-2xl bg-[#0c1424] border border-[#1b2b48] hover:border-[#2b416e] transition-all flex flex-col justify-between gap-3 shadow-md"
                          >
                            <div className="flex items-start gap-4">
                              <div className="shrink-0 space-y-1">
                                <StudioImageEditor
                                  aspect="card"
                                  compact={true}
                                  frameShape={member.photoShape || 'square'}
                                  onFrameShapeChange={(newShape) => updateCommitteeMember(idx, 'photoShape', newShape)}
                                  fallbackUrl={getCategoryDefaultAvatar({ category: 'management', name: member.name })}
                                  value={member.photoUrl || null}
                                  onChange={(url) => updateCommitteeMember(idx, 'photoUrl', url || '')}
                                />
                                <span className="block text-[10px] text-center text-slate-500 font-mono">
                                  #{idx + 1}
                                </span>
                              </div>

                              <div className="flex-1 min-w-0 space-y-2">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">Name (EN)</label>
                                    <input
                                      type="text"
                                      value={member.name}
                                      onChange={(e) => updateCommitteeMember(idx, 'name', e.target.value)}
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs font-bold text-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">Name (UR)</label>
                                    <input
                                      type="text"
                                      value={member.nameUr || ''}
                                      dir="rtl"
                                      onChange={(e) => updateCommitteeMember(idx, 'nameUr', e.target.value)}
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs font-urdu text-white"
                                    />
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">Title / Designation (EN)</label>
                                    <input
                                      type="text"
                                      value={member.titleEn}
                                      onChange={(e) => updateCommitteeMember(idx, 'titleEn', e.target.value)}
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-sky-300 font-medium"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">Title / Designation (UR)</label>
                                    <input
                                      type="text"
                                      value={member.titleUr || ''}
                                      dir="rtl"
                                      onChange={(e) => updateCommitteeMember(idx, 'titleUr', e.target.value)}
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs font-urdu text-sky-300"
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Card Footer Controls: Reorder & Remove */}
                            <div className="flex items-center justify-between pt-2 border-t border-[#1b2b48]/60 text-xs">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveCommitteeMember(idx, 'up')}
                                  title="Move Up"
                                  className="px-2 py-1 rounded-lg bg-[#131d31] hover:bg-[#1e2f4f] border border-[#21355a] text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === managementData.managementCommittee.length - 1}
                                  onClick={() => moveCommitteeMember(idx, 'down')}
                                  title="Move Down"
                                  className="px-2 py-1 rounded-lg bg-[#131d31] hover:bg-[#1e2f4f] border border-[#21355a] text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  ↓
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => removeCommitteeMember(idx)}
                                className="px-2.5 py-1 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/40 text-rose-300 hover:text-white text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Remove</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 3: DEPUTY MEDICAL SUPERINTENDENTS */}
                  {managementSubTab === 'superintendents' && (
                    <div className="space-y-4">
                      {managementData.superintendents && managementData.superintendents.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {managementData.superintendents.map((supt, idx) => (
                            <div
                              key={supt.id || idx}
                              className="p-4 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-3"
                            >
                              <div className="flex items-start gap-4">
                                <div className="shrink-0 space-y-1">
                                  <StudioImageEditor
                                    aspect="card"
                                    compact={true}
                                    frameShape={supt.photoShape || 'square'}
                                    onFrameShapeChange={(newShape) => updateSuperintendent(idx, 'photoShape', newShape)}
                                    fallbackUrl={getCategoryDefaultAvatar({ category: 'management', name: supt.name })}
                                    value={supt.photoUrl || null}
                                    onChange={(url) => updateSuperintendent(idx, 'photoUrl', url || '')}
                                  />
                                  <span className="block text-[10px] text-center text-slate-500 font-mono">
                                    #{idx + 1}
                                  </span>
                                </div>
                                <div className="flex-1 space-y-2">
                                  <input
                                    type="text"
                                    value={supt.name}
                                    onChange={(e) => updateSuperintendent(idx, 'name', e.target.value)}
                                    placeholder="Doctor Name"
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs font-bold text-white"
                                  />
                                  <input
                                    type="text"
                                    value={supt.titleEn}
                                    onChange={(e) => updateSuperintendent(idx, 'titleEn', e.target.value)}
                                    placeholder="Title (e.g. DMS Day Shift)"
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-sky-300"
                                  />
                                  <input
                                    type="text"
                                    value={supt.credentialsEn || ''}
                                    onChange={(e) => updateSuperintendent(idx, 'credentialsEn', e.target.value)}
                                    placeholder="Credentials (e.g. MBBS, M.Phil)"
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-slate-300"
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 rounded-2xl bg-[#0c1424] border border-[#1b2b48] text-center space-y-3">
                          <Stethoscope className="w-8 h-8 text-slate-500 mx-auto" />
                          <p className="text-xs text-slate-400">
                            No separate Deputy Medical Superintendents currently staged. DMS profiles can be configured here.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            {/* Floating Action Dock when Draft is Modified */}
          {isDirty && (
            <div className="fixed bottom-6 right-8 z-50 flex items-center gap-3 p-2.5 pl-4 rounded-2xl bg-[#09101d]/95 backdrop-blur-md border border-emerald-500/50 shadow-2xl shadow-emerald-950/80 animate-in fade-in slide-in-from-bottom-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="text-xs font-bold text-white">
                  Unsaved Changes <span className="text-emerald-400 font-mono">({dirtyCount})</span>
                </span>
              </div>
              <div className="h-4 w-px bg-[#1e3256]" />
              <button
                type="button"
                onClick={handleResetToDefaults}
                className="px-3 py-1.5 rounded-xl border border-[#21355a] bg-[#131d31] hover:bg-[#1b2b48] text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={() => handleSaveSection('All Modified Settings')}
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white text-xs font-black shadow-lg shadow-emerald-600/30 transition-all flex items-center gap-2 cursor-pointer"
              >
                {saving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                <span>Save All Changes</span>
              </button>
            </div>
          )}
        </main>
      </div>
      <StudioCommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        items={commandPaletteItems}
      />
    </div>
  )
}

export default function WebsiteContentStudio() {
  return (
    <Suspense
      fallback={
        <div className="w-full h-screen bg-[#070B14] text-slate-100 flex items-center justify-center">
          <div className="text-center space-y-3">
            <RefreshCw className="h-8 w-8 text-sky-400 animate-spin mx-auto" />
            <p className="text-xs text-slate-400">Loading Website Content Studio...</p>
          </div>
        </div>
      }
    >
      <ContentStudioInner />
    </Suspense>
  )
}
