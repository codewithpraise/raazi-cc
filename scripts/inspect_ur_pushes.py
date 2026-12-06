with open('d:/raazi/raazi-platform/out/ur/legal/complaints.html', 'r', encoding='utf-8') as f:
    ur_base = f.read()

import re
pushes = re.findall(r'self\.__next_f\.push\(\[(.*?)\]\)', ur_base, re.DOTALL)
print('Total pushes in UR complaints.html:', len(pushes))
for i in range(min(5, len(pushes))):
    print(f'Push {i}: {pushes[i][:150]}')
