with open('raazi-platform/out/doctors.html', 'r', encoding='utf-8') as f:
    html = f.read()

import re
for name in ['Abdul Rehman PT', 'Adnan Qadir', 'Abdul Mateen PT', 'Aamir Nawaz Khan']:
    pos = html.find(name)
    if pos != -1:
        card_snip = html[pos:pos+2000]
        # find OPD
        opd_pos = card_snip.find('OPD')
        if opd_pos != -1:
            snippet = card_snip[opd_pos:opd_pos+300]
            clean = re.sub(r'<[^>]+>', ' | ', snippet)
            clean = re.sub(r'(\s*\|\s*)+', ' | ', clean).strip(' | ')
            print(f'{name} -> {clean}')
