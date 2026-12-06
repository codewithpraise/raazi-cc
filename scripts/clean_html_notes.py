import re

html_files = [
    'raazi-platform/out/doctors.html',
    'raazi-platform/out/index.html',
    'raazi-platform/out/ur.html',
    'raazi-platform/out/doctors/index.html',
    'raazi-platform/out/ur/doctors.html',
    'raazi-platform/out/ur/index.html',
    'raazi-platform/out/ur/doctors/index.html',
]

for p in html_files:
    try:
        with open(p, 'r', encoding='utf-8') as fp:
            c = fp.read()
        orig = c
        c = re.sub(r'\\\"scheduleNote\\\"\s*:\s*\\\"Verified Clinic Session\\\"', r'\"scheduleNote\":\"\"', c, flags=re.IGNORECASE)
        c = re.sub(r'\"scheduleNote\"\s*:\s*\"Verified Clinic Session\"', r'\"scheduleNote\":\"\"', c, flags=re.IGNORECASE)
        c = re.sub(r'Verified\s+Clinic\s+Session:\s*', '', c, flags=re.IGNORECASE)
        c = re.sub(r'Verified\s+Clinic\s+Session', '', c, flags=re.IGNORECASE)
        if c != orig:
            with open(p, 'w', encoding='utf-8') as fp:
                fp.write(c)
            print(f'Cleaned {p}')
    except Exception as e:
        print(f'Error on {p}: {e}')
