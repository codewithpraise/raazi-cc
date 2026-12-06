file_path = "src/components/admin/WebsiteContentStudio.tsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add fields to StudioNewsArticle interface
interface_old = """export interface StudioNewsArticle {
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
}"""

interface_new = """export interface StudioNewsArticle {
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
  imagePosition?: 'top' | 'left' | 'none'
}"""

# 2. Add image controls to each bulletin card
bulletin_old = """            {/* Live Card Preview */}
            <div className="p-4 rounded-xl bg-white text-slate-900 border border-slate-200 space-y-2">"""

bulletin_new = """            {/* Bulletin Image & Layout Controls */}
            <div className="p-3 rounded-xl bg-[#080d19] border border-[#1b2b48] space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-bold text-sky-300 uppercase tracking-wider">
                  Bulletin Photograph & Layout
                </label>
                <div className="flex items-center gap-1.5">
                  {!art.imageUrl ? (
                    <button
                      type="button"
                      onClick={() => {
                        const next = newsArticles.map((a, i) => i === idx ? { ...a, imageUrl: '/media/news/newsroom.jpg', imagePosition: 'top' as const } : a)
                        setNewsArticles(next)
                        saveToLocalStorage()
                      }}
                      className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer transition-all shadow-sm flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>+ Add Image</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const next = newsArticles.map((a, i) => i === idx ? { ...a, imageUrl: null, imagePosition: 'none' as const } : a)
                        setNewsArticles(next)
                        saveToLocalStorage()
                      }}
                      className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-rose-600/80 hover:bg-rose-600 text-white cursor-pointer transition-all shadow-sm flex items-center gap-1"
                    >
                      <X className="w-3 h-3" />
                      <span>✕ Hide Image</span>
                    </button>
                  )}
                </div>
              </div>

              {art.imageUrl && (
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { pos: 'top', label: 'Top Banner' },
                      { pos: 'left', label: 'Image on Left' },
                      { pos: 'none', label: 'No Image' },
                    ].map((p) => (
                      <button
                        key={p.pos}
                        type="button"
                        onClick={() => {
                          const next = newsArticles.map((a, i) => i === idx ? { ...a, imagePosition: p.pos as any } : a)
                          setNewsArticles(next)
                          saveToLocalStorage()
                        }}
                        className={cn(
                          'px-2 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer text-center',
                          (art.imagePosition || 'top') === p.pos
                            ? 'bg-sky-600 text-white border-sky-400 shadow-sm'
                            : 'bg-[#060A14] text-slate-300 border-[#17243B] hover:bg-[#101b2f]'
                        )}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <StudioImageEditor
                    value={art.imageUrl}
                    onChange={(url) => {
                      const next = newsArticles.map((a, i) => i === idx ? { ...a, imageUrl: url } : a)
                      setNewsArticles(next)
                      saveToLocalStorage()
                    }}
                    label="Bulletin Article Image"
                    aspect="wide"
                  />
                </div>
              )}
            </div>

            {/* Live Card Preview */}
            <div className="p-4 rounded-xl bg-white text-slate-900 border border-slate-200 space-y-2">"""

content_norm = content.replace("\r\n", "\n")
interface_old_norm = interface_old.replace("\r\n", "\n")
interface_new_norm = interface_new.replace("\r\n", "\n")
bulletin_old_norm = bulletin_old.replace("\r\n", "\n")
bulletin_new_norm = bulletin_new.replace("\r\n", "\n")

if interface_old_norm in content_norm:
    content_norm = content_norm.replace(interface_old_norm, interface_new_norm, 1)
    print("SUCCESS: StudioNewsArticle interface updated.")
else:
    print("WARNING: StudioNewsArticle old interface not found.")

if bulletin_old_norm in content_norm:
    content_norm = content_norm.replace(bulletin_old_norm, bulletin_new_norm, 1)
    print("SUCCESS: Bulletin image controls added.")
else:
    print("WARNING: Bulletin old section not found.")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content_norm)

print("Saved bulletin image controls patch.")

