import os

target = b'children: schedule.weeklyTimingDisplay'
replacement = b'children: (schedule.weeklyTimingDisplay ? (schedule.weeklyTimingDisplay.indexOf(" \xc2\xb7 ") !== -1 ? schedule.weeklyTimingDisplay.split(" \xc2\xb7 ").slice(1).join(" \xc2\xb7 ") : schedule.weeklyTimingDisplay) : "")'

count_total = 0
files_patched = 0

for root, dirs, files in os.walk('raazi-platform/out/_next/static/chunks'):
    for fname in files:
        if not fname.endswith('.js'):
            continue
        fpath = os.path.join(root, fname)
        with open(fpath, 'rb') as fp:
            b = fp.read()
        
        c = b.count(target)
        if c > 0:
            b_new = b.replace(target, replacement)
            with open(fpath, 'wb') as fp:
                fp.write(b_new)
            count_total += c
            files_patched += 1
            print(f"Patched {fpath}: {c} occurrences")

print(f"Total chunks patched: {files_patched}, total replacements: {count_total}")
