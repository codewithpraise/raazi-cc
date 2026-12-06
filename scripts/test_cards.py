with open('raazi-platform/out/doctors.html', 'r', encoding='utf-8') as f:
    html = f.read()

import re
for name in ['Dr Abdul Rehman PT', 'Dr Adnan Qadir', 'Dr Abdul Mateen PT', 'Dr Aamir Nawaz Khan']:
    pos = html.find(name)
    if pos != -1:
        # find the card
        card_snip = html[pos:pos+1500]
        # find OPD line
        for line in card_snip.splitlines():
            if 'OPD' in line:
                clean = re.sub(r'<[^>]+>', ' ', line)
                clean = re.sub(r'\s+', ' ', clean).strip()
                print(f'{name} -> {clean}')
