import os, re

p1 = 'raazi-platform/out/raazi-operations/content-studio.html'
p2 = 'raazi-platform/out/raazi-operations/content-studio/index.html'

for p in [p1, p2]:
    if os.path.exists(p):
        with open(p, 'r', encoding='utf-8') as f:
            c = f.read()
        print(f'{p}: length {len(c)}')
        title = re.findall(r'<title>(.*?)</title>', c)
        print('  Title:', title)
        scripts = re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', c)
        print('  Scripts:', scripts)
        # Check body content snippet
        body_idx = c.find('<body')
        if body_idx != -1:
            print('  Body snippet:', repr(c[body_idx:body_idx+300]))
    else:
        print(f'{p} DOES NOT EXIST!')
