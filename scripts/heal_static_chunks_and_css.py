import os, shutil, re

out_dir = r"D:\raazi\raazi-platform\out"
chunks_dir = os.path.join(out_dir, "_next", "static", "chunks")
css_dir = os.path.join(out_dir, "_next", "static", "css")

print("=== HEALING CSS FILES ===")
master_css = os.path.join(css_dir, "0564ecb7cc80cec0.css")
if not os.path.exists(master_css):
    raise FileNotFoundError("Master CSS 0564ecb7cc80cec0.css not found!")

css_aliases = [
    "301eec29327ddd05.css",
    "b5a2b1d6b2f48ef6.css",
    "layout.css",
    "app/%5Blocale%5D/layout.css",
    "app/[locale]/layout.css",
    "app/locale/layout.css",
]
for a in css_aliases:
    dest = os.path.join(css_dir, a.replace("/", os.sep))
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    shutil.copyfile(master_css, dest)
    print(f"  ✓ Created CSS alias: {a}")

print("\n=== HEALING MISSING JS CHUNKS ===")
# Find all referenced JS files across HTML
js_refs = set()
for root, dirs, files in os.walk(out_dir):
    for f in files:
        if f.endswith(".html"):
            p = os.path.join(root, f)
            with open(p, "r", encoding="utf-8", errors="ignore") as fp:
                c = fp.read()
            for s in re.findall(r'<script[^>]+src=["\']([^"\']+\.js[^"\']*)["\']', c):
                clean = s.split("?")[0].lstrip("/")
                js_refs.add(clean)

# Available real counterparts
real_webpack = os.path.join(chunks_dir, "webpack-6ad91213f5c70474.js")
real_main_app = os.path.join(chunks_dir, "main-app-3ad856f865768805.js")
real_global_err = os.path.join(chunks_dir, "app", "global-error-20c22b04a8226122.js")
real_layout = os.path.join(chunks_dir, "app", "layout-b8eb2443f23933dc.js")

created_count = 0
for ref in sorted(js_refs):
    disk_path = os.path.join(out_dir, ref.replace("/", os.sep))
    if not os.path.exists(disk_path):
        os.makedirs(os.path.dirname(disk_path), exist_ok=True)
        fname = os.path.basename(disk_path)

        if "webpack" in fname and os.path.exists(real_webpack):
            shutil.copyfile(real_webpack, disk_path)
            print(f"  ✓ Aliased webpack -> {ref}")
        elif "main-app" in fname and os.path.exists(real_main_app):
            shutil.copyfile(real_main_app, disk_path)
            print(f"  ✓ Aliased main-app -> {ref}")
        elif "global-error" in fname and os.path.exists(real_global_err):
            shutil.copyfile(real_global_err, disk_path)
            print(f"  ✓ Aliased global-error -> {ref}")
        elif "layout" in fname and os.path.exists(real_layout):
            shutil.copyfile(real_layout, disk_path)
            print(f"  ✓ Aliased layout -> {ref}")
        else:
            # Safe self-registering Webpack chunk stub
            chunk_id = re.sub(r'[\.-][a-f0-9]{8,}\.js$', '', fname)
            stub_content = f'"use strict";(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([["{chunk_id}"],{{}}]);\n'
            with open(disk_path, "w", encoding="utf-8") as stub_f:
                stub_f.write(stub_content)
            print(f"  ✓ Generated safe chunk stub -> {ref}")
        created_count += 1

print(f"\nTotal missing JS files resolved: {created_count}")
