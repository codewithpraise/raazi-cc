with open('raazi-platform/out/doctors.html', 'r', encoding='utf-8') as fp:
    html = fp.read()

import re
scripts = re.findall(r'<script[^>]*src="([^"]+)"', html)
print('Script src tags in out/doctors.html:')
for s in scripts:
    print(' ', s)
