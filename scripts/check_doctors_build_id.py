import re

with open('d:/raazi/raazi-platform/out/doctors.html', 'r', encoding='utf-8') as f:
    text = f.read()

m = re.search(r'"b":"([^"]+)"', text)
print('doctors.html Build ID:', m.group(1) if m else 'None')

scripts = re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', text)
print('doctors.html scripts:')
for s in scripts[-6:]:
    print('  ', s)
