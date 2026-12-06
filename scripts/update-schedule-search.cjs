const fs = require('fs');

const path = 'd:/raazi/raazi-platform/src/components/admin/DoctorScheduleManager.tsx';
let content = fs.readFileSync(path, 'utf8');

const target = `<Search className="w-4 h-4 text-zinc-400 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 z-10" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Search doctor name, PMDC, or specialty..."
              className="w-full h-[38px] bg-[#161821] border border-zinc-700/80 rounded-xl pl-11 pr-8 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500 transition-colors"
            />`;

if (!content.includes(target)) {
  console.error('Target not found in DoctorScheduleManager.tsx');
  // Try finding with flexible line endings
  const normalizedContent = content.replace(/\r\n/g, '\n');
  const normalizedTarget = target.replace(/\r\n/g, '\n');
  if (normalizedContent.includes(normalizedTarget)) {
    const replacement = `<Search className="w-4 h-4 text-zinc-400 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 z-20" />
            <input
              type="text"
              dir="ltr"
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Search doctor name, PMDC, or specialty..."
              style={{ paddingLeft: '2.75rem', paddingRight: '2.25rem' }}
              className="w-full h-[38px] bg-[#161821] border border-zinc-700/80 rounded-xl !pl-11 !pr-8 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500 transition-colors relative z-10"
            />`;
    content = normalizedContent.replace(normalizedTarget, replacement);
    fs.writeFileSync(path, content, 'utf8');
    console.log('Successfully replaced search input in DoctorScheduleManager.tsx (normalized)');
    process.exit(0);
  }
  process.exit(1);
}

const replacement = `<Search className="w-4 h-4 text-zinc-400 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 z-20" />
            <input
              type="text"
              dir="ltr"
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Search doctor name, PMDC, or specialty..."
              style={{ paddingLeft: '2.75rem', paddingRight: '2.25rem' }}
              className="w-full h-[38px] bg-[#161821] border border-zinc-700/80 rounded-xl !pl-11 !pr-8 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500 transition-colors relative z-10"
            />`;

content = content.replace(target, replacement);
fs.writeFileSync(path, content, 'utf8');
console.log('Successfully updated DoctorScheduleManager.tsx search input');

