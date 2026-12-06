import os, re

out_dir = r"D:\raazi\raazi-platform\out"
css_dir = os.path.join(out_dir, "_next", "static", "css")

print("=== ACTUAL CSS FILES IN OUT ===")
actual_css = set(os.listdir(css_dir)) if os.path.exists(css_dir) else set()
for f in sorted(actual_css):
    print("  ", f)

print("\n=== CHECKING HTML FILES IN OUT FOR MISSING CSS/JS ===")
missing_report = {}

for root, dirs, files in os.walk(out_dir):
    for file in files:
        if file.endswith(".html"):
            full_path = os.path.join(root, file)
            rel_path = os.path.relpath(full_path, out_dir).replace("\\", "/")
            with open(full_path, "r", encoding="utf-8", errors="ignore") as fp:
                html = fp.read()
            
            # Find all stylesheet links
            css_matches = re.findall(r'<link[^>]+href=["\']([^"\']+\.css[^"\']*)["\'][^>]*>', html)
            # Find all script src
            js_matches = re.findall(r'<script[^>]+src=["\']([^"\']+\.js[^"\']*)["\'][^>]*>', html)

            missing_css = []
            for href in css_matches:
                clean_href = href.split("?")[0].lstrip("/")
                disk_path = os.path.join(out_dir, clean_href.replace("/", os.sep))
                if not os.path.exists(disk_path):
                    missing_css.append(href)

            missing_js = []
            for src in js_matches:
                clean_src = src.split("?")[0].lstrip("/")
                disk_path = os.path.join(out_dir, clean_src.replace("/", os.sep))
                if not os.path.exists(disk_path):
                    missing_js.append(src)

            if missing_css or missing_js or len(css_matches) == 0:
                missing_report[rel_path] = {
                    "total_css": len(css_matches),
                    "missing_css": missing_css,
                    "total_js": len(js_matches),
                    "missing_js": missing_js,
                }

print(f"Total HTML files checked: {sum(len(f) for _, _, f in os.walk(out_dir) if any(x.endswith('.html') for x in f))}")
print(f"HTML files with issues: {len(missing_report)}")
for path, info in sorted(missing_report.items()):
    print(f"\n{path}:")
    print(f"  Total CSS: {info['total_css']}, Missing: {info['missing_css']}")
    if info['missing_js']:
        print(f"  Total JS: {info['total_js']}, Missing JS: {info['missing_js'][:3]}...")
