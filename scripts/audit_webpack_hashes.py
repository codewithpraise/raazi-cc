import os, re

out_dir = r"D:\raazi\raazi-platform\out"
webpack_builds = {}

for root, dirs, files in os.walk(out_dir):
    for f in files:
        if f.endswith('.html'):
            p = os.path.join(root, f)
            rel = os.path.relpath(p, out_dir).replace('\\', '/')
            with open(p, 'r', encoding='utf-8', errors='ignore') as fp:
                c = fp.read()
            m = re.findall(r'webpack-[a-f0-9]+\.js', c)
            wp = m[0] if m else 'None'
            webpack_builds.setdefault(wp, []).append(rel)

print(f"Total HTML files: {sum(len(v) for v in webpack_builds.values())}")
for wp, files in webpack_builds.items():
    print(f"\nWebpack: {wp} (Count: {len(files)})")
    for f in files[:10]:
        print(f"  {f}")
    if len(files) > 10:
        print(f"  ... and {len(files) - 10} more")
