with open('src/components/admin/WebsiteContentStudio.tsx', 'r', encoding='utf-8') as f:
    s = f.read()

target = """                          {/* Navigation Buttons Row */}
                          <div className="flex items-center gap-1 shrink-0 text-xs font-bold">
                            <span className="px-2.5 py-1.5 rounded-xl bg-blue-500/20 text-sky-300 border border-sky-500/40">
                              Home
                            </span>
                            <span className="px-2 py-1.5 rounded-xl text-slate-300 hover:text-white flex items-center gap-0.5">
                              <span>Consultants</span>
                              <ChevronDown className="h-3 w-3 text-slate-400" />
                            </span>
                            <span className="px-2 py-1.5 rounded-xl text-slate-300 hover:text-white flex items-center gap-0.5">
                              <span>Services</span>
                              <ChevronDown className="h-3 w-3 text-slate-400" />
                            </span>
                            <span className="px-2.5 py-1.5 rounded-xl text-slate-300 hover:text-white">
                              Patient Portal
                            </span>
                            <span className="px-2 py-1.5 rounded-xl text-slate-300 hover:text-white flex items-center gap-0.5">
                              <span>Home Services</span>
                              <ChevronDown className="h-3 w-3 text-slate-400" />
                            </span>
                            
                            {/* CAREER PAGE BUTTON (VISIBLE IN LIVE SITE NAVBAR) */}
                            <span className="px-3 py-1.5 rounded-xl bg-emerald-950/70 text-emerald-300 border border-emerald-500/50 flex items-center gap-1.5 shadow-xs font-bold">
                              <Briefcase className="h-3.5 w-3.5 text-emerald-400" />
                              <span>Careers</span>
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            </span>
                          </div>"""

replacement = """                          {/* Navigation Buttons Row — Dynamically Reactive to navPrimaryItems */}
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
                          </div>"""

if target in s:
    s = s.replace(target, replacement)
    with open('src/components/admin/WebsiteContentStudio.tsx', 'w', encoding='utf-8') as f:
        f.write(s)
    print("Replaced static navbar preview with reactive navPrimaryItems mapping!")
else:
    print("Target not found!")

