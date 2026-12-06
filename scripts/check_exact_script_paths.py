import os

with open('d:/raazi/raazi-platform/out/legal/complaints.html', 'r', encoding='utf-8') as f:
    html = f.read()

import re
scripts = re.findall(r'<script[^>]*src=["\']([^"\']+)["\']', html)
print('Checking each script in out/:')
for s in scripts:
    clean = s.split('?')[0].lstrip('/')
    p1 = os.path.join('d:/raazi/raazi-platform/out', clean.replace('/', os.sep))
    # Also check decoded version ([locale] instead of %5Blocale%5D)
    decoded = clean.replace('%5Blocale%5D', '[locale]')
    p2 = os.path.join('d:/raazi/raazi-platform/out', decoded.replace('/', os.sep))
    # Also check encoded version (%5Blocale%5D instead of [locale])
    encoded = clean.replace('[locale]', '%5Blocale%5D')
    p3 = os.path.join('d:/raazi/raazi-platform/out', encoded.replace('/', os.sep))
    print(f"{clean}:")
    print(f"  as is:   {os.path.exists(p1)}")
    print(f"  decoded: {os.path.exists(p2)}")
    print(f"  encoded: {os.path.exists(p3)}")
