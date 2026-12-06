import os

target = b'children: schedule.weeklyTimingDisplay'

found = []
for root, dirs, files in os.walk('raazi-platform/out/_next/static/chunks'):
    for fname in files:
        if not fname.endswith('.js'):
            continue
        fpath = os.path.join(root, fname)
        with open(fpath, 'rb') as fp:
            b = fp.read()
        if target in b:
            found.append(fpath)

print(f"Remaining chunks with unpatched children: schedule.weeklyTimingDisplay: {len(found)}")
