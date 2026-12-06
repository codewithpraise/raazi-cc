import os, re

out_dir = r"d:\raazi\raazi-platform\out"

build_counts = {}
for root, dirs, files in os.walk(out_dir):
    for f in files:
        if f.endswith('.html'):
            p = os.path.join(root, f)
            rel = os.path.relpath(p, out_dir)
            try:
                c = open(p, 'r', encoding='utf-8').read()
                m = re.search(r'\"b\":\"([^\"]+)\"', c)
                bid = m.group(1) if m else 'No build ID'
                build_counts[bid] = build_counts.get(bid, []) + [rel]
            except:
                pass

for bid, flist in build_counts.items():
    print(f"Build ID '{bid}': {len(flist)} pages")
    print(f"  Sample pages: {flist[:5]}")
