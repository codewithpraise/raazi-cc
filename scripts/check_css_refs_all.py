import os, re

out_dir = r"D:\raazi\raazi-platform\out"
css_refs = {}

for root, dirs, files in os.walk(out_dir):
    for f in files:
        if f.endswith(".html"):
            p = os.path.join(root, f)
            with open(p, "r", encoding="utf-8", errors="ignore") as fp:
                c = fp.read()
            hrefs = re.findall(r'<link[^>]+href=["\']([^"\']+\.css[^"\']*)["\']', c)
            for h in hrefs:
                clean = h.split("?")[0]
                css_refs[clean] = css_refs.get(clean, 0) + 1

print("CSS references across all HTML files:")
for h, count in sorted(css_refs.items(), key=lambda x: -x[1]):
    disk = os.path.join(out_dir, h.lstrip("/").replace("/", os.sep))
    exists = os.path.exists(disk)
    size = os.path.getsize(disk) if exists else 0
    print(f"  [{'EXISTS' if exists else 'MISSING'}] {h:45} (used in {count} pages, size: {size:,} bytes)")
