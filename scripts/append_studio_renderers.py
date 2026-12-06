import os

studio_path = os.path.join(os.path.dirname(__file__), '..', 'src', 'components', 'admin', 'WebsiteContentStudio.tsx')
with open(studio_path, 'r', encoding='utf-8') as f:
    code = f.read()

print(f"Read file, length: {len(code)}")

renderers_code = '''
  // ═══════════════════════════════════════════════════════════════════════════
  // DEDICATED FULL CONTENT STUDIO RENDERER: ABOUT US (/about)
  // ═══════════════════════════════════════════════════════════════════════════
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
                setAboutHeroImage(newUrl)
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
'''

# 1. Insert renderers right before:
# const filteredNavItems = useMemo(() => {
target_filtered_nav = "  // Filtered sidebar items if user searches in sidebar\n  const filteredNavItems = useMemo(() => {"
if target_filtered_nav in code and "renderAboutStudioContent = () =>" not in code:
    code = code.replace(target_filtered_nav, renderers_code + "\n" + target_filtered_nav)
    print("1. Added all page renderers before filteredNavItems")

# 2. Add JSX branches for newly added tabs
new_tab_jsx = """              {/* ═══════════════════════════════════════════════════════════ */}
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
                  {renderAppointmentsStudioContent()}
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
"""

target_careers_tab = "{activeTab === 'careers' && ("
if target_careers_tab in code and "activeTab === 'about'" not in code:
    code = code.replace(target_careers_tab, new_tab_jsx + "\n              " + target_careers_tab)
    print("2. Added activeTab branches in main body")

with open(studio_path, 'w', encoding='utf-8') as f:
    f.write(code)

print("Saved updated WebsiteContentStudio.tsx successfully!")

