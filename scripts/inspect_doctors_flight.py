with open('d:/raazi/raazi-platform/out/doctors.html', 'r', encoding='utf-8') as f:
    html = f.read()

import re
pushes = re.findall(r'self\.__next_f\.push\(\[(.*?)\]\)', html, re.DOTALL)
print('Total flight pushes in doctors.html:', len(pushes))
for i in range(min(5, len(pushes))):
    print(f'Doctors Push {i}:')
    print(pushes[i][:200])
    print('---')
