import os
import zipfile
import shutil
import time

out_dir = r"D:\raazi\raazi-platform\out"
platform_zip = r"D:\raazi\raazi-platform\raazi-static-export.zip"
root_zip = r"D:\raazi\raazi-static-export.zip"
out_cpanel_zip = r"D:\raazi\raazi-platform\out\raazi-production-cpanel.zip"
out_static_zip = r"D:\raazi\raazi-platform\out\raazi-static-export.zip"
out_dated_zip = r"D:\raazi\raazi-platform\out\raazi-platform-production-2026-11-18.zip"

print(f"Starting packaging of {out_dir}...", flush=True)
t0 = time.time()

# Pre-clean old zip files to ensure clean state
for zp in [platform_zip, root_zip, out_cpanel_zip, out_static_zip, out_dated_zip]:
    if os.path.exists(zp):
        try:
            os.remove(zp)
            print(f"Removed previous archive: {zp}", flush=True)
        except Exception as e:
            print(f"Warning removing {zp}: {e}", flush=True)

# Live server data files — MUST NEVER BE INCLUDED IN CPANEL ZIP!
PROTECTED_DATA_FILES = {
    'doctor_overrides.json',
    '.permanent_vault_overrides.json',
    'studio_content.json',
    '.permanent_vault_studio.json',
    'cms_content.json',
}

STORED_EXTS = {'.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.mp4', '.pdf', '.woff2', '.ttf', '.otf', '.gz'}

total_files = 0
for root, dirs, files in os.walk(out_dir):
    for f in files:
        if f.endswith('.zip'):
            continue
        if f in PROTECTED_DATA_FILES or 'override' in f.lower() or 'vault' in f.lower() or 'studio_content' in f.lower():
            rel_check = os.path.relpath(os.path.join(root, f), out_dir).replace('\\', '/')
            if 'api/data' in rel_check:
                continue
        total_files += 1

print(f"Total files to archive: {total_files}", flush=True)

processed = 0
with zipfile.ZipFile(platform_zip, "w") as zf:
    for root, dirs, files in os.walk(out_dir):
        for file in files:
            if file.endswith('.zip'):
                continue
            if file in PROTECTED_DATA_FILES or 'override' in file.lower() or 'vault' in file.lower() or 'studio_content' in file.lower():
                rel_check = os.path.relpath(os.path.join(root, file), out_dir).replace('\\', '/')
                if 'api/data' in rel_check:
                    print(f"  [PROTECTED] Skipping live data file: {rel_check}", flush=True)
                    continue
            full_path = os.path.join(root, file)
            rel_path = os.path.relpath(full_path, out_dir).replace('\\', '/')
            ext = os.path.splitext(file)[1].lower()
            if ext in STORED_EXTS:
                zf.write(full_path, rel_path, compress_type=zipfile.ZIP_STORED)
            else:
                zf.write(full_path, rel_path, compress_type=zipfile.ZIP_DEFLATED, compresslevel=1)
            processed += 1
            if processed % 200 == 0 or processed == total_files:
                print(f"Archived {processed}/{total_files} files ({(processed/total_files*100):.1f}%)...", flush=True)

print(f"Zip created in {time.time()-t0:.1f}s. Replicating archives...", flush=True)
shutil.copyfile(platform_zip, root_zip)
shutil.copyfile(platform_zip, out_cpanel_zip)
shutil.copyfile(platform_zip, out_static_zip)
shutil.copyfile(platform_zip, out_dated_zip)

size_mb = os.path.getsize(out_cpanel_zip) / (1024 * 1024)
print(f"SUCCESS! All archives replicated.", flush=True)
print(f"Primary zip inside out/ : {out_cpanel_zip} ({size_mb:.2f} MB)", flush=True)
print(f"Dated zip inside out/   : {out_dated_zip}", flush=True)
print(f"Mirror zip inside out/  : {out_static_zip}", flush=True)
print(f"Platform root zip       : {platform_zip}", flush=True)
print(f"Repository root zip     : {root_zip}", flush=True)

