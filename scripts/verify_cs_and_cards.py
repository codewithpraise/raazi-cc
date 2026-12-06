import re
import os

cs_path = r'd:\raazi\raazi-platform\out\raazi-operations\content-studio.html'
with open(cs_path, 'r', encoding='utf-8') as f:
    html = f.read()

scripts = re.findall(r'src=["\']([^"\']+\.js[^"\']*)["\']', html)
print(f"Total script tags in content-studio.html: {len(scripts)}")
missing = 0
for s in scripts:
    clean_s = s.split('?')[0].lstrip('/')
    p = os.path.join(r'd:\raazi\raazi-platform\out', clean_s.replace('/', os.sep))
    exists = os.path.exists(p)
    if not exists:
        print(f"❌ Missing: {s} -> {p}")
        missing += 1
    else:
        print(f"✓ Found: {s}")

if missing == 0:
    print("ALL SCRIPTS EXIST ON DISK FOR CONTENT STUDIO!")
else:
    print(f"WARNING: {missing} scripts missing!")
