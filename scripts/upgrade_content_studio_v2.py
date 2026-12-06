import re

file_path = "d:/raazi/raazi-platform/src/components/admin/WebsiteContentStudio.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update lucide-react imports if needed
if "PanelLeftClose" not in content:
    content = content.replace("RotateCcw,", "RotateCcw,\n  PanelLeftClose,\n  PanelLeftOpen,\n  Download,\n  Upload,\n  ArrowUpDown,")

# 2. Add new state variables right after editingBlockId
state_insertion = """  const [editingBlockId, setEditingBlockId] = useState<string | null>(null)

  // Sidebar & Layout Controls
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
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
  const fileInputRef = React.useRef<HTMLInputElement>(null)"""

content = content.replace(
    "  const [editingBlockId, setEditingBlockId] = useState<string | null>(null)",
    state_insertion
)

# 3. Add Settings and Pages extended state variables
settings_state_marker = "  const [footerVisionEn, setVisionEn] = useState('To be the premier humanitarian teaching hospital, recognized for patient-centered compassion, advanced surgical care, and ethical healthcare leadership.')"

extended_settings_state = """  const [footerVisionEn, setVisionEn] = useState('To be the premier humanitarian teaching hospital, recognized for patient-centered compassion, advanced surgical care, and ethical healthcare leadership.')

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
  const [socialYoutube, setSocialYoutube] = useState('https://youtube.com/@AlkhidmatRaaziHospital')
  const [socialInstagram, setSocialInstagram] = useState('https://instagram.com/alkhidmatraazi')
  const [socialLinkedin, setSocialLinkedin] = useState('https://linkedin.com/company/alkhidmat-raazi-hospital')

  // 9. Extended Public Pages
  const [patientGuideVisitingEn, setPatientGuideVisitingEn] = useState('General Visiting Hours: 04:00 PM - 07:00 PM. Maximum 2 attendants per patient in private rooms, 1 attendant in general wards.')
  const [patientGuideAdmissionEn, setPatientGuideAdmissionEn] = useState('Admission requires CNIC, consultant admission order, and emergency triage stamp.')
  const [careerNoticeEn, setCareerNoticeEn] = useState('Medical Officers, Staff Nurses, and Technical Residencies. Send CV to careers@raazihospital.com.pk.')
  const [impactSummaryEn, setImpactSummaryEn] = useState('Over 20 years, Raazi Hospital has delivered 500,000+ subsidized medical treatments through Alkhidmat Foundation.')
  const [patientRightsCharterEn, setPatientRightsCharterEn] = useState('Every patient has the right to respectful, confidential, and quality healthcare regardless of financial status.')
  const [disclaimerNoticeEn, setDisclaimerNoticeEn] = useState('Medical information provided on this platform is for guidance and does not replace in-person diagnosis by a physician.')
  const [privacyPolicyNoticeEn, setPrivacyPolicyNoticeEn] = useState('Patient clinical records and identity are strictly confidential under PHC patient data protection guidelines.')
  const [termsOfServiceNoticeEn, setTermsOfServiceNoticeEn] = useState('By utilizing this digital platform, patients agree to standard appointment guidelines and hospital rules.')"""

content = content.replace(settings_state_marker, extended_settings_state)

# 4. Add Export & Import functions right before filteredDoctors
export_import_helpers = """  // Export Full Configuration as JSON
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
        stripEmergencyHotline,
        stripEmergencyTextEn,
        stripEmergencyTextUr,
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
        footerVisionEn,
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

  // Doctor Filters"""

content = content.replace("  // Doctor Filters", export_import_helpers)

# 5. Doctor sorting calculation
sorted_calc = """  // Sort Doctors
  const sortedDoctors = useMemo(() => {
    return [...filteredDoctors].sort((a, b) => {
      if (doctorSort === 'name') return a.name.localeCompare(b.name)
      if (doctorSort === 'dept') return a.department.localeCompare(b.department)
      if (doctorSort === 'room') return (a.displayLocationCode || '').localeCompare(b.displayLocationCode || '')
      return 0
    })
  }, [filteredDoctors, doctorSort])"""

content = content.replace(
    "  // Navigation Items Definition",
    sorted_calc + "\n\n  // Navigation Items Definition"
)

# 6. Stationary Left Rail updates in JSX
old_aside = """        <aside className="w-80 shrink-0 h-full flex flex-col bg-[#080d18] border-r border-[#15233c] select-none z-30">
          {/* Top: Section Header & Search Filter */}
          <div className="p-3.5 shrink-0 border-b border-[#15233c] space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#38bdf8] block">
                  PUBLIC WEBSITE STRUCTURE
                </span>
                <span className="text-[11px] text-slate-400 font-medium">Exact Section-Mirrored Visual CMS</span>
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#0f182a] text-sky-400 border border-[#1b2b48]">
                9 TABS
              </span>
            </div>

            {/* Quick sidebar search filter */}
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                placeholder="Filter tabs & sections..."
                className="w-full pl-8.5 pr-3 py-1.5 rounded-xl bg-[#0c1424] border border-[#1a2c4a] text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-[#0B4F9E]"
              />
              {sidebarSearch && (
                <button
                  type="button"
                  onClick={() => setSidebarSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white text-xs"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Middle: 9 Primary Section Navigation Tabs (ALWAYS STATIONARY & IN VIEW) */}
          <nav className="p-3 space-y-1 overflow-y-auto shrink-0 flex-1">
            {filteredNavItems.map((item) => {
              const Icon = item.icon
              const isCurrent = activeTab === item.id

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as StudioTab)}
                  className={cn(
                    'w-full px-3 py-2.5 rounded-xl text-left text-xs font-bold transition-all flex items-center justify-between gap-2.5 cursor-pointer',
                    isCurrent
                      ? 'bg-[#0B4F9E] text-white shadow-md shadow-[#0B4F9E]/40 ring-1 ring-sky-400/30'
                      : 'text-slate-300 hover:text-white hover:bg-[#101b2f]'
                  )}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <Icon className={cn('h-4 w-4 shrink-0', isCurrent ? 'text-white' : 'text-sky-400')} />
                    <span className="truncate">{isUrdu ? item.urLabel : item.label}</span>
                  </div>
                  <span
                    className={cn(
                      'px-1.5 py-0.5 rounded-md text-[10px] font-mono shrink-0',
                      isCurrent ? 'bg-white/20 text-white font-bold' : 'bg-[#0f182a] text-slate-400 border border-[#1b2b48]'
                    )}
                  >
                    {item.sectionsCount}
                  </span>
                </button>
              )
            })}
          </nav>"""

new_aside = """        <aside
          className={cn(
            'shrink-0 h-full flex flex-col bg-[#080d18] border-r border-[#15233c] select-none z-30 transition-all duration-200',
            isSidebarCollapsed ? 'w-20 min-w-[5rem] max-w-[5rem]' : 'w-80 min-w-[20rem] max-w-[20rem]'
          )}
        >
          {/* Top: Section Header & Search Filter */}
          <div className="p-3.5 shrink-0 border-b border-[#15233c] space-y-2.5">
            <div className="flex items-center justify-between">
              {!isSidebarCollapsed && (
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#38bdf8] block">
                    PUBLIC WEBSITE STRUCTURE
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium">Exact Section-Mirrored Visual CMS</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 ml-auto">
                {!isSidebarCollapsed && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#0f182a] text-sky-400 border border-[#1b2b48]">
                    9 TABS
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#131d31] transition-colors cursor-pointer"
                  title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar to Rail'}
                >
                  {isSidebarCollapsed ? <PanelLeftOpen className="h-4 w-4 text-sky-400" /> : <PanelLeftClose className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Quick sidebar search filter */}
            {!isSidebarCollapsed && (
              <div className="relative">
                <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={sidebarSearch}
                  onChange={(e) => setSidebarSearch(e.target.value)}
                  placeholder="Filter tabs & sections..."
                  className="w-full pl-8.5 pr-3 py-1.5 rounded-xl bg-[#0c1424] border border-[#1a2c4a] text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-[#0B4F9E]"
                />
                {sidebarSearch && (
                  <button
                    type="button"
                    onClick={() => setSidebarSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Middle: 9 Primary Section Navigation Tabs (ALWAYS STATIONARY & IN VIEW) */}
          <nav className="p-2.5 space-y-1 overflow-y-auto min-h-0 flex-1">
            {filteredNavItems.map((item) => {
              const Icon = item.icon
              const isCurrent = activeTab === item.id

              if (isSidebarCollapsed) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id as StudioTab)}
                    className={cn(
                      'w-full py-2.5 rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer relative group',
                      isCurrent
                        ? 'bg-[#0B4F9E] text-white shadow-md shadow-[#0B4F9E]/40 ring-1 ring-sky-400/30'
                        : 'text-slate-400 hover:text-white hover:bg-[#101b2f]'
                    )}
                    title={`${item.label} (${item.sectionsCount})`}
                  >
                    <Icon className={cn('h-5 w-5', isCurrent ? 'text-white' : 'text-sky-400')} />
                    <span className="text-[9px] font-mono font-bold opacity-80">{item.sectionsCount}</span>
                  </button>
                )
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as StudioTab)}
                  className={cn(
                    'w-full px-3 py-2.5 rounded-xl text-left text-xs font-bold transition-all flex items-center justify-between gap-2.5 cursor-pointer',
                    isCurrent
                      ? 'bg-[#0B4F9E] text-white shadow-md shadow-[#0B4F9E]/40 ring-1 ring-sky-400/30'
                      : 'text-slate-300 hover:text-white hover:bg-[#101b2f]'
                  )}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <Icon className={cn('h-4 w-4 shrink-0', isCurrent ? 'text-white' : 'text-sky-400')} />
                    <span className="truncate">{isUrdu ? item.urLabel : item.label}</span>
                  </div>
                  <span
                    className={cn(
                      'px-1.5 py-0.5 rounded-md text-[10px] font-mono shrink-0',
                      isCurrent ? 'bg-white/20 text-white font-bold' : 'bg-[#0f182a] text-slate-400 border border-[#1b2b48]'
                    )}
                  >
                    {item.sectionsCount}
                  </span>
                </button>
              )
            })}
          </nav>"""

content = content.replace(old_aside, new_aside)

# 7. Add Backup Export / Import buttons at bottom of sidebar
bottom_sidebar_marker = """            {/* Permanent Station Status */}
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-[#15233c]/60">"""

bottom_backup_buttons = """            {/* Backup Export / Import Controls */}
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
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-[#15233c]/60">"""

content = content.replace(bottom_sidebar_marker, bottom_backup_buttons)

# 8. Un-filter services in Tab 4 (include all 8 services)
content = content.replace(
    ".filter((s) => s.slug !== 'outpatient-clinics')\n                      .filter((s) => serviceCategoryFilter === 'all' || s.categoryEn === serviceCategoryFilter)",
    ".filter((s) => serviceCategoryFilter === 'all' || s.categoryEn === serviceCategoryFilter)"
)

# 9. Use sortedDoctors instead of filteredDoctors in doctor cards
content = content.replace(
    "{filteredDoctors.map((doc) => {",
    "{sortedDoctors.map((doc) => {"
)

# 10. Add doctor sort dropdown in Tab 2
doc_sort_marker = """                    <select
                      value={doctorPilotFilter}
                      onChange={(e: any) => setDoctorPilotFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[#21355a] bg-[#0c1424] text-xs font-semibold text-slate-300"
                    >
                      <option value="all">All Timings Modes</option>
                      <option value="pilot">Pilot Testing (Configured Timings)</option>
                      <option value="whatsapp">WhatsApp Channel Only</option>
                    </select>"""

doc_sort_extended = """                    <select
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
                    </select>"""

content = content.replace(doc_sort_marker, doc_sort_extended)

# 11. Add Section 8.3, 8.4, 8.6 in Tab 8 (Website Settings)
settings_8_2_end = """                      <div>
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
                  </div>"""

settings_8_3_and_8_4 = """                      <div>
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
                  </div>"""

content = content.replace(settings_8_2_end, settings_8_3_and_8_4)

# 12. Add 8.6 Social Channels right after 8.5 SEO
seo_end_marker = """                    <div>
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
                  </div>"""

social_8_6 = """                    <div>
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
                  </div>"""

content = content.replace(seo_end_marker, social_8_6)

# 13. Add Sections 4-10 in Tab 9 (Other Public Pages)
tab9_licenses_marker = """                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">PHC License Summary</label>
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
                  </div>
                </div>"""

tab9_extended = """                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">PHC License Summary</label>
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
                  </div>

                  {/* 4. Patient Guide (/patient-guide) */}
                  <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-3">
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
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Visiting Hours Notice</label>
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
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Admission Protocol</label>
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
                    </div>
                  </div>

                  {/* 5. Careers & Residencies (/career) */}
                  <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-5 w-5 text-emerald-400" />
                        <h3 className="text-sm font-extrabold text-white">Careers & Medical Residencies (/career)</h3>
                      </div>
                      <Link href="/career" target="_blank" className="text-sky-400 text-xs font-bold hover:underline flex items-center gap-1">
                        <span>View Live</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Recruitment & Walk-In Vacancies</label>
                      <input
                        type="text"
                        value={careerNoticeEn}
                        onChange={(e) => {
                          setCareerNoticeEn(e.target.value)
                          saveToLocalStorage()
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-white"
                      />
                    </div>
                  </div>

                  {/* 6. Humanitarian Impact (/impact) */}
                  <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-3">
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
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Impact Milestones Summary</label>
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
                  </div>

                  {/* 7. Patient Rights & Privacy Legal Pages */}
                  <div className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center gap-2">
                      <Shield className="h-5 w-5 text-sky-400" />
                      <h3 className="text-sm font-extrabold text-white">Legal, Medical Ethics & Patient Rights Policies</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Privacy Policy Notice</label>
                        <textarea
                          rows={2}
                          value={privacyPolicyNoticeEn}
                          onChange={(e) => {
                            setPrivacyPolicyNoticeEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Terms of Service</label>
                        <textarea
                          rows={2}
                          value={termsOfServiceNoticeEn}
                          onChange={(e) => {
                            setTermsOfServiceNoticeEn(e.target.value)
                            saveToLocalStorage()
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs text-slate-200"
                        />
                      </div>
                    </div>
                  </div>
                </div>"""

content = content.replace(tab9_licenses_marker, tab9_extended)

# 14. Add live preview for tabs 4, 6, 7, 8, 9 in Live Preview Mode
preview_emergency_end = """                        <div className="p-4 rounded-xl bg-[#0c1424] border border-[#1b2b48] space-y-1">
                          <strong className="text-xs font-black text-rose-400 block">
                            Block R-10: {isUrdu ? blockR10TitleUr : blockR10TitleEn}
                          </strong>
                          <p className="text-xs text-slate-300">{blockR10DescEn}</p>
                        </div>
                      </div>
                    </div>
                  )}"""

preview_all_tabs = """                        <div className="p-4 rounded-xl bg-[#0c1424] border border-[#1b2b48] space-y-1">
                          <strong className="text-xs font-black text-rose-400 block">
                            Block R-10: {isUrdu ? blockR10TitleUr : blockR10TitleEn}
                          </strong>
                          <p className="text-xs text-slate-300">{blockR10DescEn}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'services' && (
                    <div className="space-y-4">
                      <div className="border-b border-[#1b2b48] pb-2 flex items-center justify-between">
                        <h3 className="text-base font-extrabold text-white">
                          {isUrdu ? 'طبی خدمات کیٹلاگ' : 'Hospital Services Catalog (8 Core Units)'}
                        </h3>
                        <span className="text-[10px] text-emerald-400 font-bold">24/7 Available</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {servicesList.map((srv) => (
                          <div key={srv.id} className="p-3.5 rounded-xl bg-[#0c1424] border border-[#1b2b48] space-y-1">
                            <div className="flex items-center justify-between">
                              <strong className="text-xs font-bold text-white block">
                                {isUrdu ? srv.nameUr : srv.nameEn}
                              </strong>
                              {srv.is247 && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500/20 text-rose-300">24/7</span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-300 line-clamp-2">{srv.plainDescriptionEn}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === 'facilities' && (
                    <div className="space-y-4">
                      <div className="border-b border-[#1b2b48] pb-2">
                        <h3 className="text-base font-extrabold text-white">
                          {isUrdu ? 'کیمپس بلاکس اور نقشہ' : 'Campus Blocks & Wayfinding (R-1 to R-11)'}
                        </h3>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#0c1424] border border-[#1b2b48] mb-3">
                        <strong className="text-xs font-extrabold text-white block">Flagship 250-Bed Campus</strong>
                        <span className="text-[11px] text-slate-400">25/24-B-1, Chandni Chowk, Satellite Town, Rawalpindi</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {campusBlocksList.map((blk) => (
                          <div key={blk.id} className="p-2.5 rounded-lg bg-[#0c1424] border border-[#1b2b48]">
                            <span className="text-[10px] font-mono font-bold text-sky-400 block">Block {blk.code}</span>
                            <strong className="text-xs text-white block truncate">{blk.nameEn}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === 'external_links' && (
                    <div className="space-y-4">
                      <div className="border-b border-[#1b2b48] pb-2">
                        <h3 className="text-base font-extrabold text-white">
                          {isUrdu ? 'بیرونی پورٹلز اور روابط' : 'External Portals & Official Channels'}
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-xl bg-[#0c1424] border border-[#1b2b48] space-y-1">
                          <strong className="text-xs font-bold text-emerald-400 block">HMIS Online Lab Reports</strong>
                          <span className="text-[10px] font-mono text-slate-400 block truncate">{hmisLabUrl}</span>
                        </div>
                        <div className="p-3.5 rounded-xl bg-[#0c1424] border border-[#1b2b48] space-y-1">
                          <strong className="text-xs font-bold text-amber-400 block">Alkhidmat Donation Gateway</strong>
                          <span className="text-[10px] font-mono text-slate-400 block truncate">{donationGatewayUrl}</span>
                        </div>
                        <div className="p-3.5 rounded-xl bg-[#0c1424] border border-[#1b2b48] space-y-1">
                          <strong className="text-xs font-bold text-emerald-400 block">OPD Timings WhatsApp Channel</strong>
                          <span className="text-[10px] font-mono text-slate-400 block truncate">{whatsappTimingsChannelUrl}</span>
                        </div>
                        <div className="p-3.5 rounded-xl bg-[#0c1424] border border-[#1b2b48] space-y-1">
                          <strong className="text-xs font-bold text-sky-400 block">Patient WhatsApp Helpline</strong>
                          <span className="text-[10px] font-mono text-slate-400 block truncate">{whatsappOfficialUrl}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'settings' && (
                    <div className="space-y-4">
                      <div className="border-b border-[#1b2b48] pb-2">
                        <h3 className="text-base font-extrabold text-white">
                          {isUrdu ? 'ویب سائٹ گلوبل سیٹنگز' : 'Global Website Architecture & Settings'}
                        </h3>
                      </div>
                      <div className="p-4 rounded-xl bg-[#0c1424] border border-[#1b2b48] space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">Canonical Base:</span>
                          <span className="font-mono text-sky-400 font-bold">{canonicalBaseUrl}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">Emergency Phone:</span>
                          <span className="font-mono text-rose-400 font-bold">{topBarPhone}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">PHC License:</span>
                          <span className="font-mono text-emerald-400 font-bold">{phcLicenseNo} ({phcLicenseCategory})</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'pages' && (
                    <div className="space-y-4">
                      <div className="border-b border-[#1b2b48] pb-2">
                        <h3 className="text-base font-extrabold text-white">
                          {isUrdu ? 'دیگر عوامی صفحات' : 'Public Information & Regulatory Pages'}
                        </h3>
                      </div>
                      <div className="p-4 rounded-xl bg-[#0c1424] border border-[#1b2b48] space-y-3">
                        <div>
                          <strong className="text-xs text-sky-400 block">About Raazi Hospital:</strong>
                          <p className="text-xs text-slate-300 mt-0.5">{aboutIntroEn}</p>
                        </div>
                        <div>
                          <strong className="text-xs text-emerald-400 block">Hospital Management:</strong>
                          <p className="text-xs text-slate-300 mt-0.5">{managementBoardEn}</p>
                        </div>
                        <div>
                          <strong className="text-xs text-amber-400 block">Licenses & Accreditations:</strong>
                          <p className="text-xs text-slate-300 mt-0.5">{licensesPhcEn}</p>
                        </div>
                      </div>
                    </div>
                  )}"""

content = content.replace(preview_emergency_end, preview_all_tabs)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Upgrade script executed successfully!")
