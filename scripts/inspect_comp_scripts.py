with open('d:/raazi/raazi-platform/out/legal/complaints.html', 'r', encoding='utf-8') as f:
    html = f.read()

import re
scripts = re.findall(r'<script[^>]*src=["\']([^"\']+)["\']', html)
print('Complaints scripts count:', len(scripts))
for s in scripts:
    print(' ', s)
