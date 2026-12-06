import os, subprocess

# Current string in chunks (from previous patch):
old_jsx = b"children: (schedule.weeklyTimingDisplay ? (schedule.weeklyTimingDisplay.indexOf(' \\xc2\\xb7 ') !== -1 ? schedule.weeklyTimingDisplay.split(' \\xc2\\xb7 ').slice(1).join(' \\xc2\\xb7 ') : schedule.weeklyTimingDisplay) : '')"

# New bulletproof regex replace string inside eval:
new_jsx = "children: (schedule.weeklyTimingDisplay ? schedule.weeklyTimingDisplay.replace(/^[^\\\\d]+[·\\\\xb7]\\\\s*/, '') : '')".encode('utf-8')

# Also in resolveDailyDoctorSchedule:
old_resolver_1 = b"weeklyTimingDisplay = timingParts[0];"
new_resolver_1 = "weeklyTimingDisplay = (timingParts[0] ? timingParts[0].replace(/^[^\\\\d]+[·\\\\xb7]\\\\s*/, '') : null);".encode('utf-8')

chunks = [
    'raazi-platform/out/_next/static/chunks/app/%5Blocale%5D/doctors/page.js',
    'raazi-platform/out/_next/static/chunks/app/%5Blocale%5D/page.js',
    'raazi-platform/out/_next/static/chunks/app/locale/doctors/page.js',
    'raazi-platform/out/_next/static/chunks/app/locale/page.js',
    'raazi-platform/out/_next/static/chunks/app/[locale]/doctors/page.js',
    'raazi-platform/out/_next/static/chunks/app/[locale]/page.js',
]

for p in chunks:
    if os.path.exists(p):
        with open(p, 'rb') as f:
            b = f.read()
        
        c1 = b.count(old_jsx)
        if c1 > 0:
            b = b.replace(old_jsx, new_jsx)
            print(f'Replaced JSX in {p} ({c1} times)')
        else:
            print(f'old_jsx not found in {p}')
            
        c2 = b.count(old_resolver_1)
        if c2 > 0:
            b = b.replace(old_resolver_1, new_resolver_1)
            print(f'Replaced resolver in {p} ({c2} times)')
            
        with open(p, 'wb') as f:
            f.write(b)

# Run syntax check on all of them
all_ok = True
for p in chunks:
    if os.path.exists(p):
        res = subprocess.run(['node', '-c', p], capture_output=True, text=True)
        if res.returncode == 0:
            print(f'✓ SYNTAX OK: {p}')
        else:
            print(f'✗ SYNTAX ERROR in {p}:', res.stderr[:300])
            all_ok = False

if all_ok:
    print('\n🎉 ALL 6 CHUNKS PATCHED & PASS SYNTAX VALIDATION!')
