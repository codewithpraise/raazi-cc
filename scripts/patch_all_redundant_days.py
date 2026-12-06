import os
import re

print("=== STARTING COMPLETE DEDUPLICATION PATCH ACROSS ALL FILES ===")

# 1. Patch all HTML files in out/
html_files = [
    'raazi-platform/out/doctors.html',
    'raazi-platform/out/index.html',
    'raazi-platform/out/ur.html',
    'raazi-platform/out/doctors/index.html',
    'raazi-platform/out/ur/doctors.html',
    'raazi-platform/out/ur/index.html',
    'raazi-platform/out/ur/doctors/index.html',
]

# Regex pattern for weekly timing line:
# <span class="font-medium text-zinc-700 dark:text-zinc-300(?:\s+font-urdu)?">DayPrefix · Time</span>
# Followed shortly by <div class="text-[11px] sm:text-xs font-medium...
# We want to remove DayPrefix · from the span!
pattern_en = re.compile(r'(<span class="font-medium text-zinc-700 dark:text-zinc-300">)(?:[^<·]+?)\s*·\s*([^<]+</span></div><div class="text-\[11px\])')
pattern_ur = re.compile(r'(<span class="font-medium text-zinc-700 dark:text-zinc-300 font-urdu">)(?:[^<·]+?)\s*·\s*([^<]+</span></div><div class="text-\[11px\][^"]*font-urdu)')

total_html_cleaned = 0
for p in html_files:
    if not os.path.exists(p):
        continue
    with open(p, 'r', encoding='utf-8', errors='ignore') as fp:
        content = fp.read()
    orig = content
    content, c1 = pattern_en.subn(r'\1\2', content)
    content, c2 = pattern_ur.subn(r'\1\2', content)
    if content != orig:
        with open(p, 'w', encoding='utf-8') as fp:
            fp.write(content)
        total_html_cleaned += (c1 + c2)
        print(f"Patched {p}: {c1} EN replacements, {c2} UR replacements")

print(f"Total HTML replacements: {total_html_cleaned}")

# 2. Patch all JS chunk files in out/_next/static/chunks/
total_js_patched = 0
for root, dirs, files in os.walk('raazi-platform/out/_next/static/chunks'):
    for fname in files:
        if not fname.endswith('.js'):
            continue
        fpath = os.path.join(root, fname)
        with open(fpath, 'r', encoding='utf-8', errors='ignore') as fp:
            c = fp.read()
        orig = c

        # Replace weeklyTimingDisplay direct child rendering:
        # Match both \r\n and \n variants
        c = re.sub(
            r'children:\s*schedule\.weeklyTimingDisplay\s*([,\r\n])',
            r"children: (schedule.weeklyTimingDisplay ? (schedule.weeklyTimingDisplay.indexOf(' · ') !== -1 ? schedule.weeklyTimingDisplay.split(' · ').slice(1).join(' · ') : schedule.weeklyTimingDisplay) : '')\1",
            c
        )

        # In resolveDoctorScheduleForDate inside chunk:
        # replace weeklyTimingDisplay = "".concat(dayPrefixes[0], " \xb7 ").concat(times.join(...))
        # with weeklyTimingDisplay = times.join(...)
        c = re.sub(
            r'weeklyTimingDisplay\s*=\s*""\.concat\(dayPrefixes\[0\],\s*"[^"]*"\)\.concat\(times\.join\([^)]+\)\);',
            r'weeklyTimingDisplay = times.join(isUrdu ? " اور " : " & ");',
            c
        )
        c = re.sub(
            r'weeklyTimingDisplay\s*=\s*""\.concat\(dayPrefixes\[0\],\s*"[^"]*"\)\.concat\(times\.join\(isUrdu\s*\?\s*\' اور \'\s*:\s*\' & \'\)\);',
            r'weeklyTimingDisplay = times.join(isUrdu ? " اور " : " & ");',
            c
        )
        # Also in single shift: if timingParts.length === 1 && timingParts[0]:
        # weeklyTimingDisplay = timingParts[0].indexOf(' · ') !== -1 ? timingParts[0].split(' · ').slice(1).join(' · ') : timingParts[0];
        c = re.sub(
            r'if\s*\(timingParts\.length\s*===\s*1\s*&&\s*timingParts\[0\]\)\s*\{\s*weeklyTimingDisplay\s*=\s*timingParts\[0\];',
            r"if (timingParts.length === 1 && timingParts[0]) { weeklyTimingDisplay = (timingParts[0].indexOf(' · ') !== -1 ? timingParts[0].split(' · ').slice(1).join(' · ') : timingParts[0]);",
            c
        )

        if c != orig:
            with open(fpath, 'w', encoding='utf-8') as fp:
                fp.write(c)
            total_js_patched += 1
            print(f"Patched JS chunk: {fpath}")

print(f"Total JS chunks patched: {total_js_patched}")

# 3. Final verification of out/doctors.html and out/ur/doctors.html
check_en = re.compile(r'<span class="font-medium text-zinc-700 dark:text-zinc-300">([^<]+)</span></div><div class="text-\[11px\][^"]*">([^<]+)</div>')
with open('raazi-platform/out/doctors.html', 'r', encoding='utf-8') as fp:
    html_en = fp.read()
matches_en = check_en.findall(html_en)
print(f"Verification EN doctors.html: Total weekly schedule cards = {len(matches_en)}")
reman_en = [m for m in matches_en if ' · ' in m[0]]
print(f"Remaining redundant day cards in EN: {len(reman_en)}")
for m in reman_en:
    print("  ->", m)

check_ur = re.compile(r'<span class="font-medium text-zinc-700 dark:text-zinc-300 font-urdu">([^<]+)</span></div><div class="text-\[11px\][^"]*font-urdu[^"]*">([^<]+)</div>')
with open('raazi-platform/out/ur/doctors.html', 'r', encoding='utf-8') as fp:
    html_ur = fp.read()
matches_ur = check_ur.findall(html_ur)
print(f"Verification UR doctors.html: Total weekly schedule cards = {len(matches_ur)}")
reman_ur = [m for m in matches_ur if ' · ' in m[0]]
print(f"Remaining redundant day cards in UR: {len(reman_ur)}")
for m in reman_ur:
    print("  ->", m)
