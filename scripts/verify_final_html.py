with open('raazi-platform/out/doctors.html', 'r', encoding='utf-8') as fp:
    html = fp.read()

import re

# Check scripts
scripts = re.findall(r'<script[^>]*src="([^"]+)"', html)
print("Scripts with ?v=:")
for s in scripts:
    print(" ", s)

# Check Rehman PT
idx = html.find('Dr Abdul Rehman PT</h3>')
print("\nDr Abdul Rehman PT card snippet:")
print(html[idx:idx+450])

# Check Adnan Qadir
idx2 = html.find('Dr Adnan Qadir</h3>')
print("\nDr Adnan Qadir card snippet:")
print(html[idx2:idx2+450])
