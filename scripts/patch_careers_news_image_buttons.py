import re

file_path = "src/components/admin/WebsiteContentStudio.tsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Careers dynamic sections image position buttons
careers_old = """            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
            )}"""

careers_new = """            {/* Image Layout Position with Interactive Buttons & Quick Add/Hide */}
            <div className="p-3 rounded-xl bg-[#080d19] border border-[#1b2b48] space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-bold text-sky-300 uppercase tracking-wider">
                  Featured Section Image & Layout Position
                </label>
                <div className="flex items-center gap-1.5">
                  {sec.imagePosition === 'none' ? (
                    <button
                      type="button"
                      onClick={() => handleUpdateDynamicSection('careers', sec.id, { imagePosition: 'right' })}
                      className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer transition-all shadow-sm flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>+ Add Image</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleUpdateDynamicSection('careers', sec.id, { imagePosition: 'none' })}
                      className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-rose-600/80 hover:bg-rose-600 text-white cursor-pointer transition-all shadow-sm flex items-center gap-1"
                    >
                      <X className="w-3 h-3" />
                      <span>✕ Hide Image</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 5 Visual Interactive Position Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-1">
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
                    onClick={() => handleUpdateDynamicSection('careers', sec.id, { imagePosition: p.pos as any })}
                    className={cn(
                      'px-2 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer text-center',
                      (sec.imagePosition || 'top') === p.pos
                        ? 'bg-sky-600 text-white border-sky-400 shadow-sm'
                        : 'bg-[#060A14] text-slate-300 border-[#17243B] hover:bg-[#101b2f]'
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {sec.imagePosition !== 'none' && (
                <div className="pt-2">
                  <StudioImageEditor
                    value={sec.imageUrl}
                    onChange={(url) => handleUpdateDynamicSection('careers', sec.id, { imageUrl: url || '' })}
                    label="Vacancy Section Photograph"
                    aspect="wide"
                  />
                </div>
              )}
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
            </div>"""

# 2. News dynamic sections image position buttons
news_old = """            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
            )}"""

news_new = """            {/* Image Layout Position with Interactive Buttons & Quick Add/Hide */}
            <div className="p-3 rounded-xl bg-[#080d19] border border-[#1b2b48] space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-bold text-sky-300 uppercase tracking-wider">
                  Featured Announcement Image & Layout Position
                </label>
                <div className="flex items-center gap-1.5">
                  {sec.imagePosition === 'none' ? (
                    <button
                      type="button"
                      onClick={() => handleUpdateDynamicSection('news', sec.id, { imagePosition: 'right' })}
                      className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer transition-all shadow-sm flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>+ Add Image</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleUpdateDynamicSection('news', sec.id, { imagePosition: 'none' })}
                      className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-rose-600/80 hover:bg-rose-600 text-white cursor-pointer transition-all shadow-sm flex items-center gap-1"
                    >
                      <X className="w-3 h-3" />
                      <span>✕ Hide Image</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 5 Visual Interactive Position Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-1">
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
                    onClick={() => handleUpdateDynamicSection('news', sec.id, { imagePosition: p.pos as any })}
                    className={cn(
                      'px-2 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer text-center',
                      (sec.imagePosition || 'top') === p.pos
                        ? 'bg-sky-600 text-white border-sky-400 shadow-sm'
                        : 'bg-[#060A14] text-slate-300 border-[#17243B] hover:bg-[#101b2f]'
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {sec.imagePosition !== 'none' && (
                <div className="pt-2">
                  <StudioImageEditor
                    value={sec.imageUrl}
                    onChange={(url) => handleUpdateDynamicSection('news', sec.id, { imageUrl: url || '' })}
                    label="Featured Image for Announcement"
                    aspect="wide"
                  />
                </div>
              )}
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
            </div>"""

# Normalize line endings
content_norm = content.replace("\r\n", "\n")
careers_old_norm = careers_old.replace("\r\n", "\n")
careers_new_norm = careers_new.replace("\r\n", "\n")
news_old_norm = news_old.replace("\r\n", "\n")
news_new_norm = news_new.replace("\r\n", "\n")

if careers_old_norm in content_norm:
    content_norm = content_norm.replace(careers_old_norm, careers_new_norm, 1)
    print("SUCCESS: Careers dynamic section buttons replaced.")
else:
    print("WARNING: Careers old section not found.")

if news_old_norm in content_norm:
    content_norm = content_norm.replace(news_old_norm, news_new_norm, 1)
    print("SUCCESS: News dynamic section buttons replaced.")
else:
    print("WARNING: News old section not found.")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content_norm)

print("Saved patch.")

