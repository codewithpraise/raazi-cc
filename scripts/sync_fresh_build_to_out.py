import os
import shutil
import re
import time

rootDir = r"D:\raazi\raazi-platform"
outDir = os.path.join(rootDir, "out")
nextStaticDir = os.path.join(rootDir, ".next", "static")
outNextStaticDir = os.path.join(outDir, "_next", "static")
serverAppDir = os.path.join(rootDir, ".next", "server", "app")

print("=== SYNCING FRESH BUILD TO OUT DIRECTORY ===")

# 1. Sync .next/static to out/_next/static
if os.path.exists(nextStaticDir):
    print("1. Copying .next/static/ to out/_next/static/ ...", flush=True)
    os.makedirs(outNextStaticDir, exist_ok=True)
    copied = 0
    for root, dirs, files in os.walk(nextStaticDir):
        rel = os.path.relpath(root, nextStaticDir)
        dest_root = os.path.join(outNextStaticDir, rel)
        os.makedirs(dest_root, exist_ok=True)
        for f in files:
            src = os.path.join(root, f)
            dst = os.path.join(dest_root, f)
            shutil.copy2(src, dst)
            copied += 1
    print(f"   ✓ Copied {copied} static assets", flush=True)

# 2. Mirror [locale] and %5Blocale%5D directories
appChunksDir = os.path.join(outDir, "_next", "static", "chunks", "app")
if os.path.exists(appChunksDir):
    print("2. Mirroring [locale] chunk directories ...")
    unencoded = os.path.join(appChunksDir, "[locale]")
    encoded = os.path.join(appChunksDir, "%5Blocale%5D")
    plain = os.path.join(appChunksDir, "locale")
    
    if os.path.exists(unencoded):
        if os.path.exists(encoded):
            shutil.rmtree(encoded, ignore_errors=True)
        shutil.copytree(unencoded, encoded)
        if os.path.exists(plain):
            shutil.rmtree(plain, ignore_errors=True)
        shutil.copytree(unencoded, plain)
    elif os.path.exists(encoded):
        if os.path.exists(unencoded):
            shutil.rmtree(unencoded, ignore_errors=True)
        shutil.copytree(encoded, unencoded)
        if os.path.exists(plain):
            shutil.rmtree(plain, ignore_errors=True)
        shutil.copytree(encoded, plain)
    print("   ✓ Mirrored [locale] chunk directories")

# 3. Deploy ALL freshly compiled HTML pages from .next/server/app to out/
print("3. Deploying ALL freshly built HTML files from .next/server/app to out/ ...")
deployed_pages = 0

# Remove any exposed /admin directory from out/ so /admin strictly returns 404
for stale_admin in [os.path.join(outDir, "admin"), os.path.join(outDir, "admin.html")]:
    if os.path.isdir(stale_admin):
        shutil.rmtree(stale_admin, ignore_errors=True)
        print(f"   ✓ Removed exposed directory: {stale_admin}")
    elif os.path.isfile(stale_admin):
        os.remove(stale_admin)
        print(f"   ✓ Removed exposed file: {stale_admin}")

def write_out_html(dest_rel, html_content):
    dest_path = os.path.join(outDir, dest_rel.replace("/", os.sep))
    os.makedirs(os.path.dirname(dest_path), exist_ok=True)
    with open(dest_path, "w", encoding="utf-8") as df:
        df.write(html_content)

if os.path.exists(serverAppDir):
    fresh_html_count = sum(
        1 for r, _, fs in os.walk(serverAppDir)
        if not os.path.relpath(r, serverAppDir).replace("\\", "/").startswith(("admin", "(payload)", "_"))
        for f in fs if f.endswith(".html")
    )
    if fresh_html_count >= 200:
        purged_html = 0
        for root, _, files in os.walk(outDir):
            rel_r = os.path.relpath(root, outDir).replace("\\", "/")
            if rel_r.startswith(("api", "media", "images", "documents", "_next")):
                continue
            for f in files:
                if f.endswith(".html"):
                    os.remove(os.path.join(root, f))
                    purged_html += 1
        print(f"   ✓ Cleared {purged_html} stale HTML files from out/ prior to syncing {fresh_html_count} compiled pages")
        # Prune stale empty directories left behind from renamed/removed slugs so Apache never hits empty dirs
        pruned_dirs = 0
        for root_dir_walk, _, _ in os.walk(outDir, topdown=False):
            rel_walk = os.path.relpath(root_dir_walk, outDir).replace("\\", "/")
            if rel_walk == "." or rel_walk.startswith(("api", "media", "images", "documents", "fonts", "_next", ".well-known")):
                continue
            try:
                if not os.listdir(root_dir_walk):
                    os.rmdir(root_dir_walk)
                    pruned_dirs += 1
            except OSError:
                pass
        if pruned_dirs:
            print(f"   ✓ Pruned {pruned_dirs} stale empty directories from out/")

    for root, dirs, files in os.walk(serverAppDir):
        rel_root = os.path.relpath(root, serverAppDir).replace("\\", "/")
        if rel_root == ".":
            rel_root = ""

        # Never copy internal Payload /admin HTML into static out/
        if rel_root == "admin" or rel_root.startswith("admin/") or rel_root.startswith("(payload)") or rel_root.startswith("_"):
            continue

        for fname in files:
            if not fname.endswith(".html"):
                continue
            if fname.startswith("_") or fname == "404.html":
                continue

            src_path = os.path.join(root, fname)
            rel_file = f"{rel_root}/{fname}" if rel_root else fname

            # Skip root placeholder en/ur fallback artifacts if not real route
            with open(src_path, "r", encoding="utf-8", errors="ignore") as sf:
                html_content = sf.read()

            # Map en.html -> index.html, en.html, en/index.html
            if rel_file == "en.html":
                for dest in ["index.html", "en.html", "en/index.html"]:
                    write_out_html(dest, html_content)
                deployed_pages += 1
            elif rel_file == "ur.html":
                for dest in ["ur.html", "ur/index.html"]:
                    write_out_html(dest, html_content)
                deployed_pages += 1
            elif rel_file.startswith("en/"):
                sub = rel_file[3:]  # e.g. "feedback.html" or "doctors/abdul-manan-medicine.html"
                stem = sub[:-5]     # strip .html
                for dest in [sub, f"{stem}/index.html", f"en/{sub}", f"en/{stem}/index.html"]:
                    write_out_html(dest, html_content)
                deployed_pages += 1
            elif rel_file.startswith("ur/"):
                sub = rel_file[3:]
                stem = sub[:-5]
                for dest in [f"ur/{sub}", f"ur/{stem}/index.html"]:
                    write_out_html(dest, html_content)
                deployed_pages += 1
            elif rel_file.startswith("raazi-operations/") or rel_file in ("raazi-operations.html", "clinical-reception-portal.html", "queue-display.html"):
                stem = rel_file[:-5]
                for dest in [rel_file, f"{stem}/index.html"]:
                    write_out_html(dest, html_content)
                deployed_pages += 1
                if deployed_pages % 50 == 0:
                    print(f"   ... deployed {deployed_pages} pages", flush=True)
            elif rel_file == "_not-found.html":
                write_out_html("404.html", html_content)
                deployed_pages += 1

print(f"   ✓ Dynamically deployed {deployed_pages} freshly compiled pages across all routes and locales", flush=True)

# 4. Copy public/api/proxy.php to out/api/proxy.php
proxy_src = os.path.join(rootDir, "public", "api", "proxy.php")
proxy_dest = os.path.join(outDir, "api", "proxy.php")
os.makedirs(os.path.dirname(proxy_dest), exist_ok=True)
shutil.copyfile(proxy_src, proxy_dest)
print("4. Synchronized out/api/proxy.php")

import urllib.parse
import concurrent.futures

# 5. Rewrite /_next/image to direct static paths in out/ HTML files
print("5. Rewriting /_next/image paths in HTML files ...", flush=True)
pattern = re.compile(r'src="/_next/image\?url=([^&"]+?)(?:&[^"]*)?"')

def rep_src(m):
    raw = m.group(1)
    target = urllib.parse.unquote(raw)
    if not target.startswith("http") and not target.startswith("/"):
        target = "/" + target
    return f'src="{target}"'

new_v = f"v={int(time.time() * 1000)}"
cb_pattern = re.compile(r'\?v=\d+')
html_files = [
    os.path.join(r, f)
    for r, _, fs in os.walk(outDir)
    for f in fs
    if f.endswith(".html")
]

def _rewrite_html(hpath):
    try:
        with open(hpath, "r", encoding="utf-8", errors="ignore") as fp:
            content = fp.read()
        modified = False
        if '/_next/image?url=' in content:
            content = pattern.sub(rep_src, content)
            modified = True
        if '?v=' in content:
            content = cb_pattern.sub(f'?{new_v}', content)
            modified = True
        if modified:
            with open(hpath, "w", encoding="utf-8") as fp:
                fp.write(content)
            return 1
        return 0
    except Exception as e:
        print(f"   ⚠️ Error processing {hpath}: {e}", flush=True)
        return 0

html_count = 0
modified_count = 0
with concurrent.futures.ThreadPoolExecutor(max_workers=24) as pool:
    for res in pool.map(_rewrite_html, html_files):
        modified_count += res
        html_count += 1
        if html_count % 300 == 0 or html_count == len(html_files):
            print(f"   Processed {html_count}/{len(html_files)} HTML files...", flush=True)

print(f"   ✓ Scanned {html_count} HTML files, updated {modified_count} files with direct images and cache busters", flush=True)

# 6. Regenerate fresh production sitemap.xml and robots.txt for https://alkhidmatraazi.com
print("6. Generating fresh production sitemap.xml & robots.txt for https://alkhidmatraazi.com ...", flush=True)
import datetime
import html as _html

CANONICAL_BASE = "https://alkhidmatraazi.com"
lastmod_iso = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")

sitemap_paths = [
    ("", 1.0, "daily"),
    ("/about", 0.7, "weekly"),
    ("/appointments", 0.7, "weekly"),
    ("/career", 0.7, "weekly"),
    ("/contact", 0.7, "weekly"),
    ("/departments", 0.8, "weekly"),
    ("/doctor-timings", 0.8, "daily"),
    ("/doctors", 0.9, "daily"),
    ("/donate", 0.7, "weekly"),
    ("/e-services", 0.7, "weekly"),
    ("/emergency", 0.9, "daily"),
    ("/feedback", 0.6, "monthly"),
    ("/gallery", 0.7, "weekly"),
    ("/impact", 0.7, "weekly"),
    ("/legal", 0.5, "monthly"),
    ("/legal/accessibility", 0.5, "monthly"),
    ("/legal/complaints", 0.5, "monthly"),
    ("/legal/donation-policy", 0.5, "monthly"),
    ("/legal/emergency-disclaimer", 0.5, "monthly"),
    ("/legal/medical-disclaimer", 0.5, "monthly"),
    ("/legal/patient-rights", 0.5, "monthly"),
    ("/legal/privacy", 0.5, "monthly"),
    ("/legal/terms", 0.5, "monthly"),
    ("/licenses", 0.6, "monthly"),
    ("/locations", 0.7, "weekly"),
    ("/management", 0.7, "weekly"),
    ("/news", 0.8, "daily"),
    ("/patient-guide", 0.7, "weekly"),
    ("/search", 0.6, "weekly"),
    ("/services", 0.9, "daily"),
]

url_seen = set()
url_entries = []

def _add_url(path_str, priority, freq):
    full = f"{CANONICAL_BASE}{path_str}" if path_str else CANONICAL_BASE
    if full in url_seen:
        return
    url_seen.add(full)
    url_entries.append(
        f"<url>\n<loc>{_html.escape(full)}</loc>\n<lastmod>{lastmod_iso}</lastmod>\n<changefreq>{freq}</changefreq>\n<priority>{priority}</priority>\n</url>"
    )

for sp, prio, freq in sitemap_paths:
    _add_url(sp, prio, freq)
    _add_url(f"/ur{sp}", round(max(0.4, prio - 0.05), 2), freq)

for subdir, prio, freq in [("doctors", 0.8, "weekly"), ("departments", 0.8, "weekly"), ("services", 0.8, "weekly"), ("e-services", 0.7, "weekly"), ("news", 0.6, "monthly")]:
    folder = os.path.join(outDir, subdir)
    if os.path.isdir(folder):
        for fn in sorted(os.listdir(folder)):
            if not fn.endswith(".html") or fn == "index.html":
                continue
            slug = fn[:-5]
            _add_url(f"/{subdir}/{slug}", prio, freq)
            if os.path.isfile(os.path.join(outDir, "ur", subdir, fn)):
                _add_url(f"/ur/{subdir}/{slug}", round(max(0.4, prio - 0.05), 2), freq)

sitemap_xml = (
    '<?xml version="1.0" encoding="UTF-8"?>\n'
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + "\n".join(url_entries)
    + "\n</urlset>\n"
)
with open(os.path.join(outDir, "sitemap.xml"), "w", encoding="utf-8") as sm_fp:
    sm_fp.write(sitemap_xml)

robots_src = os.path.join(rootDir, "public", "robots.txt")
if os.path.isfile(robots_src):
    shutil.copyfile(robots_src, os.path.join(outDir, "robots.txt"))

print(f"   ✓ Wrote fresh out/sitemap.xml ({len(url_entries)} URLs) anchored to {CANONICAL_BASE}", flush=True)
print("ALL SYNC OPERATIONS COMPLETED SUCCESSFULLY!", flush=True)
