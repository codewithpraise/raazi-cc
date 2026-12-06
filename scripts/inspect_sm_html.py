import re

with open('raazi-platform/out/raazi-operations/schedule-manager.html', 'r', encoding='utf-8') as f:
    c = f.read()

print('Length of schedule-manager.html:', len(c))
scripts = re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', c)
print('Scripts in schedule-manager.html:')
for s in scripts:
    print(' -', s)
body_idx = c.find('<body')
print('Body snippet:', repr(c[body_idx:body_idx+300]))
