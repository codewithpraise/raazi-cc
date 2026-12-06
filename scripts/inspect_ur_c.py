with open('d:/raazi/raazi-platform/out/ur/legal/complaints.html', 'r', encoding='utf-8') as f:
    ur_base = f.read()

import re
pushes = re.findall(r'self\.__next_f\.push\(\[(.*?)\]\)', ur_base, re.DOTALL)
for i in range(min(5, len(pushes))):
    if '"c":' in pushes[i]:
        print(f'UR Push {i}:')
        print(pushes[i][:300])
