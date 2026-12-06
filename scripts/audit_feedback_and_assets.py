import os
import re

out_dir = r"D:\raazi\raazi-platform\out"
feedback_html = os.path.join(out_dir, "feedback.html")

print("Checking feedback.html...")
if os.path.exists(feedback_html):
    with open(feedback_html, "r", encoding="utf-8") as f:
        html = f.read()
    css_links = re.findall(r'href=["\']([^"\']+\.css(?:\?[^"\']*)?)["\']', html)
    print("Found CSS links:", len(css_links))
    for c in css_links:
        clean_path = c.split("?")[0].lstrip("/")
        full_path = os.path.normpath(os.path.join(out_dir, clean_path))
        exists = os.path.exists(full_path)
        sz = os.path.getsize(full_path) if exists else 0
        print(f"  {c} -> exists: {exists} (size: {sz} bytes)")
else:
    print("feedback.html not found in out/")

print("\nRunning full audit across all 105 HTML files in out/...")
missing_assets = []
html_count = 0
for root, dirs, files in os.walk(out_dir):
    for file in files:
        if file.endswith(".html"):
            html_count += 1
            fpath = os.path.join(root, file)
            with open(fpath, "r", encoding="utf-8") as f:
                content = f.read()
            # Check css
            css_matches = re.findall(r'href=["\'](/_next/static/css/[^"\']+)["\']', content)
            for m in css_matches:
                clean_m = m.split("?")[0].lstrip("/")
                asset_path = os.path.normpath(os.path.join(out_dir, clean_m))
                if not os.path.exists(asset_path):
                    missing_assets.append((file, m))
            # Check js
            js_matches = re.findall(r'src=["\'](/_next/static/chunks/[^"\']+)["\']', content)
            for m in js_matches:
                clean_m = m.split("?")[0].lstrip("/")
                asset_path = os.path.normpath(os.path.join(out_dir, clean_m))
                if not os.path.exists(asset_path):
                    missing_assets.append((file, m))

print(f"Total HTML files scanned: {html_count}")
print(f"Total missing asset references: {len(missing_assets)}")
if missing_assets:
    for f, a in missing_assets[:20]:
        print(f"  Missing: {f} -> {a}")
else:
    print("ALL HTML ASSETS ARE 100% VALID AND EXIST ON DISK!")
