import re

pages = ['doctors.html', 'about.html', 'contact.html', 'donate.html', 'legal/complaints.html', 'feedback.html']
for p in pages:
    full = 'd:/raazi/raazi-platform/out/' + p
    try:
        c = open(full, 'r', encoding='utf-8').read()
        m = re.search(r'"b":"([^"]+)"', c)
        print(f'{p:25}: build_id={m.group(1) if m else "None"}')
    except Exception as e:
        print(f'{p:25}: {e}')
