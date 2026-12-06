import re

FILE_PATH = 'src/components/admin/WebsiteContentStudio.tsx'

with open(FILE_PATH, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update initial states for banner, hero eyebrow, and Sunday notice
old_banner_chunk = """  // Section 1: Announcement Banner
  const [bannerActive, setBannerActive] = useState(false)
  const [bannerType, setBannerType] = useState<'info' | 'warning' | 'success'>('info')
  const [bannerTextEn, setBannerTextEn] = useState('Free Medical Camp & Specialist Consultation every Sunday at Raazi Main Complex.')
  const [bannerTextUr, setBannerTextUr] = useState('الخدمت راضی ہسپتال میں ہر اتوار فری میڈیکل کیمپ اور ماہر کنسلٹیشن')
  const [bannerLink, setBannerLink] = useState('/about')"""

new_banner_chunk = """  // Section 1: Announcement Banner
  const [bannerActive, setBannerActive] = useState(false)
  const [bannerType, setBannerType] = useState<'info' | 'warning' | 'success'>('info')
  const [bannerTextEn, setBannerTextEn] = useState('')
  const [bannerTextUr, setBannerTextUr] = useState('')
  const [bannerLink, setBannerLink] = useState('')"""

assert old_banner_chunk in content, "old_banner_chunk not found"
content = content.replace(old_banner_chunk, new_banner_chunk)

# 2. Update Sunday notice initial state
old_sunday_notice = """  const [timingsSundayNoticeEn, setTimingsSundayNoticeEn] = useState('Free Specialist OPD Consultation & Clinical Screening every Sunday morning.')
  const [timingsSundayNoticeUr, setTimingsSundayNoticeUr] = useState('ہر اتوار کی صبح سپیشلسٹ او پی ڈی اور فری طبی کیمپ۔')"""

new_sunday_notice = """  const [timingsSundayNoticeEn, setTimingsSundayNoticeEn] = useState('Specialist OPD clinical consultations and diagnostic services available according to consultant schedule.')
  const [timingsSundayNoticeUr, setTimingsSundayNoticeUr] = useState('ہسپتال میں کنسلٹنٹ معالجین شیڈول کے مطابق دستیاب ہیں۔')"""

assert old_sunday_notice in content, "old_sunday_notice not found"
content = content.replace(old_sunday_notice, new_sunday_notice)

# 3. Update hero eyebrow to include full stop by default
old_hero_eyebrow = """  // Section 3: Hero Section
  const [heroEyebrowEn, setHeroEyebrowEn] = useState('Welcome to Alkhidmat Raazi Hospital Rawalpindi')"""

new_hero_eyebrow = """  // Section 3: Hero Section
  const [heroEyebrowEn, setHeroEyebrowEn] = useState('Welcome to Alkhidmat Raazi Hospital Rawalpindi.')"""

assert old_hero_eyebrow in content, "old_hero_eyebrow not found"
content = content.replace(old_hero_eyebrow, new_hero_eyebrow)

# 4. Replace mount useEffect and persistence hydration
old_persistence_chunk = """  // Load saved draft from localStorage or API on initial mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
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
      }
    } catch {
      // Ignore parse errors
    }

    // Also attempt fetching from API
    fetch('/api/admin/content-studio')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && data?.data) {
          const d = data.data
          if (d.bannerTextEn) setBannerTextEn(d.bannerTextEn)
          if (d.missionHeadlineEn) setMissionHeadlineEn(d.missionHeadlineEn)
          if (d.hmisLabUrl) setHmisLabUrl(d.hmisLabUrl)
        }
      })
      .catch(() => {
        // Fallback gracefully
      })
  }, [])"""

new_persistence_chunk = """  const [isLoadingLiveConfig, setIsLoadingLiveConfig] = useState(true)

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
    if (Array.isArray(d.navPrimaryItems) && d.navPrimaryItems.length > 0) setNavPrimaryItems(d.navPrimaryItems)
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
    if (Array.isArray(d.carouselSlides) && d.carouselSlides.length > 0) setCarouselSlides(d.carouselSlides)

    // Section 6: Emergency Strip
    if (d.stripEmergencyHotline !== undefined) setStripEmergencyHotline(d.stripEmergencyHotline)
    if (d.stripEmergencyTextEn !== undefined) setStripEmergencyTextEn(d.stripEmergencyTextEn)
    if (d.stripEmergencyTextUr !== undefined) setStripEmergencyTextUr(d.stripEmergencyTextUr)

    // Section 7: Featured Doctors
    if (Array.isArray(d.featuredDoctorIds) && d.featuredDoctorIds.length > 0) setFeaturedDoctorIds(d.featuredDoctorIds)

    // Section 8: Metrics
    if (d.metric1Value !== undefined) setMetric1Value(d.metric1Value)
    if (d.metric1LabelEn !== undefined) setMetric1LabelEn(d.metric1LabelEn)
    if (d.metric1LabelUr !== undefined) setMetric1LabelUr(d.metric1LabelUr)
    if (d.metric2Value !== undefined) setMetric2Value(d.metric2Value)
    if (d.metric2LabelEn !== undefined) setMetric2LabelEn(d.metric2LabelEn)
    if (d.metric2LabelUr !== undefined) setMetric2LabelUr(d.metric2LabelUr)
    if (d.metric3Value !== undefined) setMetric3Value(d.metric3Value)
    if (d.metric3LabelEn !== undefined) setMetric3LabelEn(d.metric3LabelEn)
    if (d.metric3LabelUr !== undefined) setMetric3LabelUr(d.metric3LabelUr)
    if (d.metric4Value !== undefined) setMetric4Value(d.metric4Value)
    if (d.metric4LabelEn !== undefined) setMetric4LabelEn(d.metric4LabelEn)
    if (d.metric4LabelUr !== undefined) setMetric4LabelUr(d.metric4LabelUr)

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
    if (d.blockR5MapsUrl !== undefined) setBlockR5MapsUrl(d.blockR5MapsUrl)
    if (d.blockR6TitleEn !== undefined) setBlockR6TitleEn(d.blockR6TitleEn)
    if (d.blockR6MapsUrl !== undefined) setBlockR6MapsUrl(d.blockR6MapsUrl)
    if (d.blockR10TitleEn !== undefined) setBlockR10TitleEn(d.blockR10TitleEn)
    if (d.blockR10MapsUrl !== undefined) setBlockR10MapsUrl(d.blockR10MapsUrl)

    // Section 12: External Links
    if (d.hmisLabUrl !== undefined) setHmisLabUrl(d.hmisLabUrl)
    if (d.donationGatewayUrl !== undefined) setDonationGatewayUrl(d.donationGatewayUrl)
    if (d.whatsappTimingsChannelUrl !== undefined) setWhatsappTimingsChannelUrl(d.whatsappTimingsChannelUrl)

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
  }

  // Load authoritative database configuration on initial mount
  useEffect(() => {
    let isMounted = true

    // Auto-collapse sidebar on mobile and tablet screens
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsSidebarCollapsed(true)
    }

    // Always fetch live authoritative database configuration
    fetch('/api/admin/content-studio')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && data?.success && data?.data) {
          applyLiveConfig(data.data)
          setIsDirty(false)
          setDirtyCount(0)
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data.data))
          } catch {}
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
  }, [])"""

assert old_persistence_chunk in content, "old_persistence_chunk not found"
content = content.replace(old_persistence_chunk, new_persistence_chunk)

# 5. Update handleResetToDefaults to reset to clean defaults
old_reset_chunk = """  // Reset to Authoritative Code Defaults
  const handleResetToDefaults = () => {
    if (confirm('Are you sure you want to revert all changes back to authoritative code defaults? Any unsaved local edits will be discarded.')) {
      localStorage.removeItem(STORAGE_KEY)
      setDoctorsList(DOCTORS_DATA)
      setDepartmentsList(DEPARTMENTS_DATA)
      setServicesList(SERVICES_DATA)
      setCampusBlocksList(CAMPUS_BLOCKS)
      setBannerTextEn('Free Medical Camp & Specialist Consultation every Sunday at Raazi Main Complex.')
      setMissionHeadlineEn('20 Years of Trusted Healing, Modern Surgery & Shariah Zakat Welfare')
      setVisionStatementEn('A 250-bed tertiary care healthcare landmark on Chandni Chowk, Satellite Town, delivering compassionate clinical excellence to every patient regardless of financial means.')
      setHmisLabUrl('http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx')
      setDonationGatewayUrl('https://alkhidmat.org/donate')
      setWhatsappTimingsChannelUrl('https://whatsapp.com/channel/0029Vb025tC5fM5RkDWJpQ3w')
      setIsDirty(false)
      setDirtyCount(0)
      setToastType('success')
      setToastMessage('✅ Reset all modules to authoritative defaults.')
      setTimeout(() => setToastMessage(null), 4000)
    }
  }"""

new_reset_chunk = """  // Reset to Authoritative Code Defaults
  const handleResetToDefaults = () => {
    if (confirm('Are you sure you want to revert all changes back to authoritative code defaults? Any unsaved local edits will be discarded.')) {
      localStorage.removeItem(STORAGE_KEY)
      setDoctorsList(DOCTORS_DATA)
      setDepartmentsList(DEPARTMENTS_DATA)
      setServicesList(SERVICES_DATA)
      setCampusBlocksList(CAMPUS_BLOCKS)
      setBannerActive(false)
      setBannerTextEn('')
      setBannerTextUr('')
      setBannerLink('')
      setHeroEyebrowEn('Welcome to Alkhidmat Raazi Hospital Rawalpindi.')
      setMissionHeadlineEn('20 Years of Trusted Healing, Modern Surgery & Shariah Zakat Welfare')
      setVisionStatementEn('A 250-bed tertiary care healthcare landmark on Chandni Chowk, Satellite Town, delivering compassionate clinical excellence to every patient regardless of financial means.')
      setHmisLabUrl('http://124.109.36.27/HMIS/pathology/Patient_Search_Final_Report.aspx')
      setDonationGatewayUrl('https://alkhidmat.org/donate')
      setWhatsappTimingsChannelUrl('https://whatsapp.com/channel/0029Vb025tC5fM5RkDWJpQ3w')
      setIsDirty(false)
      setDirtyCount(0)
      setToastType('success')
      setToastMessage('✅ Reset all modules to clean authoritative defaults.')
      setTimeout(() => setToastMessage(null), 4000)
    }
  }"""

assert old_reset_chunk in content, "old_reset_chunk not found"
content = content.replace(old_reset_chunk, new_reset_chunk)

# 6. Replace max-w-4xl with responsive wide layout
content = content.replace('<div className="max-w-4xl space-y-8">', '<div className="w-full max-w-[1550px] space-y-8 pb-16">')
content = content.replace('<div className="max-w-4xl space-y-6">', '<div className="w-full max-w-[1550px] space-y-8 pb-16">')

# 7. Add mobile sidebar toggle button in header and live sync indicator
old_header_brand = """            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-white tracking-tight">Website Content Studio</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#0284c7] text-white uppercase tracking-wider">
                Visual CMS
              </span>
              {isDirty && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                  <span>Draft Modified</span>
                </span>
              )}
            </div>"""

new_header_brand = """            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-black text-white tracking-tight">Website Content Studio</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#0284c7] text-white uppercase tracking-wider">
                Visual CMS
              </span>
              {isLoadingLiveConfig && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30 flex items-center gap-1 animate-pulse">
                  <RefreshCw className="w-2.5 h-2.5 animate-spin text-sky-400" />
                  <span>Syncing Live DB</span>
                </span>
              )}
              {isDirty && !isLoadingLiveConfig && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                  <span>Changes Pending Save</span>
                </span>
              )}
            </div>"""

assert old_header_brand in content, "old_header_brand not found"
content = content.replace(old_header_brand, new_header_brand)

with open(FILE_PATH, 'w', encoding='utf-8') as f:
    f.write(content)

print("WebsiteContentStudio.tsx upgraded successfully!")
