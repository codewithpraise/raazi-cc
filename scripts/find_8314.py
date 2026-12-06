import os, re

chunks_dir = r"d:\raazi\raazi-platform\out\_next\static\chunks"
for root, dirs, files in os.walk(chunks_dir):
    for f in files:
        if f.endswith('.js'):
            p = os.path.join(root, f)
            try:
                c = open(p, 'r', encoding='utf-8', errors='ignore').read()
                if '8314:' in c or '"8314":' in c or '8314,' in c or '8314]' in c:
                    rel = os.path.relpath(p, chunks_dir)
                    print(f"Found in {rel}: length={len(c)}")
            except:
                pass
