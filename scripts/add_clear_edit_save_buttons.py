import re

file_path = "d:/raazi/raazi-platform/src/components/admin/WebsiteContentStudio.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Section 1 Save Banner Button
s1_old = """                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer">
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
                      </label>"""

s1_new = """                      <div className="flex items-center gap-3">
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
                      </div>"""

content = content.replace(s1_old, s1_new)

# 2. Section 3 Save Hero Button
s3_old = """                  {/* SECTION 3: HERO SECTION (Mission & Vision) */}
                  <div id="sec-hero" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                        3
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                        Hero Section: Mission & Vision Statements
                      </span>
                    </div>"""

s3_new = """                  {/* SECTION 3: HERO SECTION (Mission & Vision) */}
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
                    </div>"""

content = content.replace(s3_old, s3_new)

# 3. Section 4 Save Search Bar Button
s4_old = """                  {/* SECTION 4: FAST DOCTOR SEARCH & SYMPTOM TRIAGE BAR */}
                  <div id="sec-search" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                        4
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                        Fast Doctor Search & Symptom Triage Bar
                      </span>
                    </div>"""

s4_new = """                  {/* SECTION 4: FAST DOCTOR SEARCH & SYMPTOM TRIAGE BAR */}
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
                    </div>"""

content = content.replace(s4_old, s4_new)

# 4. Section 5 Save Carousel Button
s5_old = """                      <span className="text-[11px] text-slate-400 font-mono">5 Media Slides Configured</span>
                    </div>"""

s5_new = """                      <div className="flex items-center gap-3">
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
                    </div>"""

content = content.replace(s5_old, s5_new, 1)

# 5. Section 6 Save Emergency Strip Button
s6_old = """                  {/* SECTION 6: 24/7 EMERGENCY FAST-ACTION STRIP */}
                  <div id="sec-emergency" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                        6
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-rose-400">
                        24/7 Emergency Fast-Action Strip
                      </span>
                    </div>"""

s6_new = """                  {/* SECTION 6: 24/7 EMERGENCY FAST-ACTION STRIP */}
                  <div id="sec-emergency" className="p-5 rounded-2xl bg-[#0c1424] border border-[#1b2b48] space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center text-xs font-black">
                          6
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-rose-400">
                          24/7 Emergency Fast-Action Strip
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveSection('Emergency Strip')}
                        className="px-2.5 py-1 rounded-lg bg-[#131d31] hover:bg-[#1b2b48] border border-[#21355a] text-rose-400 hover:text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Save className="h-3 w-3" />
                        <span>Save Strip</span>
                      </button>
                    </div>"""

content = content.replace(s6_old, s6_new)

# 6. Tab 3 Add Department button and modal
tab3_header_old = """                  <div className="flex items-center justify-between border-b border-[#1b2b48] pb-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <Stethoscope className="h-5 w-5 text-sky-400" />
                        <span>Clinical Departments & Specialties ({departmentsList.length} Core Departments)</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Synchronized with <code>src/lib/data/departments.ts</code>. Edit department head, clinical hours, and descriptions.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveSection('Departments')}
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-[#093e7d] text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <Save className="h-4 w-4" />
                      <span>Save Departments</span>
                    </button>
                  </div>"""

tab3_header_new = """                  <div className="flex flex-wrap items-center justify-between border-b border-[#1b2b48] pb-4 gap-4">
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
                  )}"""

content = content.replace(tab3_header_old, tab3_header_new)

# 7. Tab 4 Add Service button and modal
tab4_header_old = """                  <div className="flex items-center justify-between border-b border-[#1b2b48] pb-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <HeartHandshake className="h-5 w-5 text-sky-400" />
                        <span>Hospital Services Catalog ({servicesList.length} Services)</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Synchronized with <code>src/lib/data/services.ts</code> and <code>/services</code> page.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveSection('Services')}
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-[#0B4F9E] hover:bg-[#093e7d] text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <Save className="h-4 w-4" />
                      <span>Save Services</span>
                    </button>
                  </div>"""

tab4_header_new = """                  <div className="flex flex-wrap items-center justify-between border-b border-[#1b2b48] pb-4 gap-4">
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
                  )}"""

content = content.replace(tab4_header_old, tab4_header_new)

# 8. Tab 6 Save Facilities Header Button
tab6_header_old = """                  <div className="flex items-center justify-between border-b border-[#1b2b48] pb-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <FolderTree className="h-5 w-5 text-sky-400" />
                        <span>Campus Facilities & Blocks Directory ({campusBlocksList.length} Blocks)</span>
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Synchronized with <code>src/lib/data/locations.ts</code>. All Google Maps URLs are verified client records.
                      </p>
                    </div>
                    <Link
                      href="/locations"
                      target="_blank"
                      className="px-3.5 py-2 rounded-xl border border-[#21355a] bg-[#131d31] hover:bg-[#1b2b48] text-xs font-bold text-slate-300 flex items-center gap-2"
                    >
                      <span>View Public Locations Page</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>"""

tab6_header_new = """                  <div className="flex flex-wrap items-center justify-between border-b border-[#1b2b48] pb-4 gap-4">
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
                  </div>"""

content = content.replace(tab6_header_old, tab6_header_new)

# 9. Add Floating Quick-Save Dock before </main>
main_end_old = """                {/* Simulated Public Footer */}
                <div className="p-5 bg-[#050811] border-t border-[#15233c] text-center text-xs text-slate-400 space-y-2">
                  <p>{footerMissionEn}</p>
                  <span className="text-[10px] text-slate-500 font-mono block">
                    Alkhidmat Raazi Hospital · PHC Category-1 License #39521
                  </span>
                </div>
              </div>
            </div>
          )}
        </main>"""

main_end_new = """                {/* Simulated Public Footer */}
                <div className="p-5 bg-[#050811] border-t border-[#15233c] text-center text-xs text-slate-400 space-y-2">
                  <p>{footerMissionEn}</p>
                  <span className="text-[10px] text-slate-500 font-mono block">
                    Alkhidmat Raazi Hospital · PHC Category-1 License #39521
                  </span>
                </div>
              </div>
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
        </main>"""

content = content.replace(main_end_old, main_end_new)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Buttons and modals added successfully!")
