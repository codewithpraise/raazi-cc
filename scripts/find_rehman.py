with open('raazi-platform/out/doctors.html', 'r', encoding='utf-8') as f:
    html = f.read()

import re
matches = re.findall(r'Dr [A-Za-z\s\.]*Rehman[A-Za-z\s\.]*', html)
print('Doctors with Rehman:', matches)
