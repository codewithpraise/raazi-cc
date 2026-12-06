with open('raazi-platform/out/_next/static/chunks/app/%5Blocale%5D/doctors/page.js', 'r', encoding='utf-8') as fp:
    c = fp.read()

import re
matches = [m.start() for m in re.finditer(r'weeklyTimingDisplay', c)]
for idx in matches:
    print('Occurrence at', idx)
    print(c[max(0, idx-100):min(len(c), idx+300)])
    print('='*60)
