const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'src', 'components', 'admin', 'WebsiteContentStudio.tsx');
let content = fs.readFileSync(file, 'utf8');

// Find boundaries of renderCareersStudioContent and renderNewsStudioContent
const careerStart = content.indexOf('  const renderCareersStudioContent = () => (');
const newsStart = content.indexOf('  const renderNewsStudioContent = () => (');
const aboutStart = content.indexOf('  const renderAboutStudioContent = () => (');

if (careerStart === -1 || newsStart === -1 || aboutStart === -1) {
  console.error('Could not find renderer start points:', { careerStart, newsStart, aboutStart });
  process.exit(1);
}

const newCareerRenderer = `  const renderCareersStudioContent = () => (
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
            Create, style, and publish vacancies, medical residencies, CV application guidelines, and HR helpline contacts.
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

      {/* 1. Page Header & Excerpt */}
      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
          <Sparkles className="w-4 h-4" />
          <span>1. Career Page Header & Introduction</span>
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

        <div>
          <StudioImageEditor
            value={careerHeroImage}
            onChange={(url) => {
              setCareerHeroImage(url || '')
              saveToLocalStorage()
            }}
            label="Optional Career Page Hero Graphic / Campus Atmosphere"
            aspect="wide"
          />
        </div>
      </div>

      {/* 2. Dynamic Career Vacancies Engine */}
      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
            <Layers className="w-4 h-4" />
            <span>2. Dynamic Vacancies & Opportunity Sections ({careerSections.length})</span>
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
              onClick={() => handleAddCareerSectionPreset('tech')}
              className="px-2.5 py-1 rounded-lg bg-[#0c1824] border border-cyan-500/30 text-cyan-300 hover:text-white font-semibold cursor-pointer"
            >
              + Preset: Technologist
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
            className="p-5 rounded-2xl bg-[#0b1324] border border-[#1c2c48] space-y-4"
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">Image Layout Position</label>
                <select
                  value={sec.imagePosition || 'top'}
                  onChange={(e) => handleUpdateDynamicSection('careers', sec.id, { imagePosition: e.target.value as any })}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-white"
                >
                  <option value="top">Top Banner</option>
                  <option value="left">Image on Left</option>
                  <option value="right">Image on Right</option>
                  <option value="none">No Image (Text Only)</option>
                </select>
              </div>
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

            {sec.imagePosition !== 'none' && (
              <div>
                <StudioImageEditor
                  value={sec.imageUrl}
                  onChange={(url) => handleUpdateDynamicSection('careers', sec.id, { imageUrl: url || '' })}
                  label="Vacancy Section Photograph"
                  aspect="wide"
                />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* 3. CV Submission Section */}
      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
          <FileText className="w-4 h-4" />
          <span>3. CV Submission Information Card</span>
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
      </div>

      {/* 4. Human Resources Contact Desk */}
      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
          <Phone className="w-4 h-4" />
          <span>4. Human Resources Recruitment Contacts</span>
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
`;

const newNewsRenderer = `  const renderNewsStudioContent = () => (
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
            Manage public medical advisories, press releases, community health camps, and hospital announcements. Full synchronization with live /news page.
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

      {/* 1. News Page Header Card */}
      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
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
      </div>

      {/* 2. Featured Announcements & Initiatives (Dynamic Sections) */}
      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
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
              onClick={() => handleAddNewsSectionPreset('lab')}
              className="px-2.5 py-1 rounded-lg bg-[#0F201B] border border-emerald-500/30 text-emerald-300 hover:text-white font-semibold cursor-pointer"
            >
              + Preset: 24/7 Lab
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
            className="p-5 rounded-2xl bg-[#0b1324] border border-[#1c2c48] space-y-4"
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">Image Layout Position</label>
                <select
                  value={sec.imagePosition || 'top'}
                  onChange={(e) => handleUpdateDynamicSection('news', sec.id, { imagePosition: e.target.value as any })}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#21355a] bg-[#131d31] text-xs text-white"
                >
                  <option value="top">Top Banner</option>
                  <option value="left">Image on Left</option>
                  <option value="right">Image on Right</option>
                  <option value="none">No Image (Text Only)</option>
                </select>
              </div>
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

            {sec.imagePosition !== 'none' && (
              <div>
                <StudioImageEditor
                  value={sec.imageUrl}
                  onChange={(url) => handleUpdateDynamicSection('news', sec.id, { imageUrl: url || '' })}
                  label="Featured Image for Announcement"
                  aspect="wide"
                />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* 3. Published Bulletins & Press Releases (Exact Parity with Live Site) */}
      <div className="p-5 rounded-2xl bg-[#060A14] border border-[#17243B] space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
            <Newspaper className="w-4 h-4" />
            <span>3. Published Bulletins & Press Releases ({newsArticles.length})</span>
          </div>
          <button
            type="button"
            onClick={() => {
              const newArticle: StudioNewsArticle = {
                id: \`news-art-\${Date.now()}\`,
                titleEn: 'New Hospital Press Release & Health Advisory',
                titleUr: 'نیا طبی اعلان و پریس ریلیز',
                excerptEn: 'Detailed announcement regarding hospital initiatives, clinical facilities, and community health services.',
                excerptUr: 'ہسپتال کی نئی طبی خدمات اور عوامی آگاہی سے متعلق اہم پریس ریلیز۔',
                category: 'hospital_news',
                categoryLabelEn: 'Hospital News',
                categoryLabelUr: 'ہسپتال کی خبریں',
                publishedAt: new Date().toISOString(),
                isActive: true,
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
        {newsArticles.map((art, idx) => (
          <div
            key={art.id}
            className="p-5 rounded-2xl bg-[#0b1324] border border-[#1c2c48] space-y-4 shadow-sm"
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
                    const temp = next[idx]
                    next[idx] = next[idx - 1]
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
                    const temp = next[idx]
                    next[idx] = next[idx + 1]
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

            {/* Live Card Preview */}
            <div className="p-4 rounded-xl bg-white text-slate-900 border border-slate-200 space-y-2">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Live Website Bulletin Card Preview:</span>
              <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-neutral-100 text-neutral-700 border border-neutral-200">
                  {art.categoryLabelEn}
                </span>
                <span className="text-xs text-neutral-500">
                  {new Date(art.publishedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
              </div>
              <h4 className="text-sm font-bold text-neutral-900">{art.titleEn}</h4>
              <p className="text-xs text-neutral-600 leading-relaxed">{art.excerptEn}</p>
              <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-xs">
                <span className="font-semibold text-brand-red-700">Alkhidmat Rawalpindi</span>
                <span className="text-neutral-500 font-medium inline-flex items-center gap-1">Inquire with Reception <ChevronRight className="w-3 h-3" /></span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
`;

content = content.slice(0, careerStart) + newCareerRenderer + '\n\n' + newNewsRenderer + '\n\n' + content.slice(aboutStart);

fs.writeFileSync(file, content, 'utf8');
console.log('Successfully replaced renderCareersStudioContent and renderNewsStudioContent in WebsiteContentStudio.tsx');

