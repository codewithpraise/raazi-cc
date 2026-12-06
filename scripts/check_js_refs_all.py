import os, re

out_dir = r"D:\raazi\raazi-platform\out"
js_refs = {}

for root, dirs, files in os.walk(out_dir):
    for f in files:
        if f.endswith(".html"):
            p = os.path.join(root, f)
            with open(p, "r", encoding="utf-8", errors="ignore") as fp:
                c = fp.read()
            srcs = re.findall(r'<script[^>]+src=["\']([^"\']+\.js[^"\']*)["\']', c)
            for s in srcs:
                clean = s.split("?")[0]
                js_refs[clean] = js_refs.get(clean, 0) + 1

missing_js = {}
for s, count in js_refs.items():
    disk = os.path.join(out_dir, s.lstrip("/").replace("/", os.sep))
    if not os.path.exists(disk):
        missing_js[s] = count

print(f"Total distinct JS scripts referenced: {len(js_refs)}")
print(f"Total MISSING JS scripts: {len(missing_js)}")
for s, count in sorted(missing_js.items(), key=lambda x: -x[1])[:25]:
    print(f"  [MISSING] {s:65} (used in {count} pages)")
