import os, re

html_path = 'd:/raazi/raazi-platform/out/raazi-operations/content-studio.html'
with open(html_path, 'r', encoding='utf-8') as f:
    content = f.read()

scripts = re.findall(r'src=["\']([^"\']+)["\']', content)
css = re.findall(r'href=["\']([^"\']+\.css[^"\']*)["\']', content)

print('--- Checking scripts in content-studio.html ---')
for s in scripts:
    clean_s = s.split('?')[0].lstrip('/')
    p = os.path.join('d:/raazi/raazi-platform/out', clean_s)
    exists = os.path.exists(p)
    if not exists:
        print(f'MISSING JS: {s} -> {p}')
    else:
        print(f'OK: {s} ({os.path.getsize(p)} bytes)')

print('--- Checking CSS in content-studio.html ---')
for c in css:
    clean_c = c.split('?')[0].lstrip('/')
    p = os.path.join('d:/raazi/raazi-platform/out', clean_c)
    exists = os.path.exists(p)
    if not exists:
        print(f'MISSING CSS: {c} -> {p}')
    else:
        print(f'OK: {c} ({os.path.getsize(p)} bytes)')
