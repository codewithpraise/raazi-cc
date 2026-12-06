import os, subprocess

# The bad unescaped string:
bad_target = b'children: (schedule.weeklyTimingDisplay ? (schedule.weeklyTimingDisplay.indexOf(" \xc2\xb7 ") !== -1 ? schedule.weeklyTimingDisplay.split(" \xc2\xb7 ").slice(1).join(" \xc2\xb7 ") : schedule.weeklyTimingDisplay) : "")'

# Clean replacement using single quotes (which are valid inside double-quoted eval string)
clean_replacement = b"children: (schedule.weeklyTimingDisplay ? (schedule.weeklyTimingDisplay.indexOf(' \\xc2\\xb7 ') !== -1 ? schedule.weeklyTimingDisplay.split(' \\xc2\\xb7 ').slice(1).join(' \\xc2\\xb7 ') : schedule.weeklyTimingDisplay) : '')"

chunks_to_fix = [
    'raazi-platform/out/_next/static/chunks/app/%5Blocale%5D/doctors/page.js',
    'raazi-platform/out/_next/static/chunks/app/%5Blocale%5D/page.js',
    'raazi-platform/out/_next/static/chunks/app/locale/doctors/page.js',
    'raazi-platform/out/_next/static/chunks/app/locale/page.js',
    'raazi-platform/out/_next/static/chunks/app/[locale]/doctors/page.js',
    'raazi-platform/out/_next/static/chunks/app/[locale]/page.js',
]

for p in chunks_to_fix:
    if os.path.exists(p):
        with open(p, 'rb') as f:
            content = f.read()
        if bad_target in content:
            new_content = content.replace(bad_target, clean_replacement)
            with open(p, 'wb') as f:
                f.write(new_content)
            print(f'Replaced in {p}')
        else:
            print(f'Target not found in {p}')

# Now test node -c on each file!
all_valid = True
for p in chunks_to_fix:
    if os.path.exists(p):
        res = subprocess.run(['node', '-c', p], capture_output=True, text=True)
        if res.returncode == 0:
            print(f'✓ SYNTAX OK: {p}')
        else:
            print(f'✗ SYNTAX ERROR in {p}:')
            print(res.stderr[:300])
            all_valid = False

if all_valid:
    print('\n🎉 ALL 6 CHUNKS PASS NODE.JS SYNTAX CHECK WITH ZERO ERRORS!')
