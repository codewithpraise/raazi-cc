import os
import sys
import time
import zipfile
import shutil
from concurrent.futures import ThreadPoolExecutor

out_dir = r"D:\raazi\raazi-platform\out"
zip_path = r"D:\raazi\raazi-platform\raazi-static-export.zip"
parent_zip_path = r"D:\raazi\raazi-static-export.zip"
out_cpanel_zip = r"D:\raazi\raazi-platform\out\raazi-production-cpanel.zip"
out_static_zip = r"D:\raazi\raazi-platform\out\raazi-static-export.zip"

t0 = time.time()

# ─────────────────────────────────────────────────────────────────────────────
# CRITICAL: Synchronize public/api into out/api — but NEVER copy live data files.
# api/data/ contains live schedule state (doctor_overrides.json, vault, baselines).
# Extracting a zip with these files would silently OVERWRITE real schedule data on cPanel.
# proxy.php self-initializes them on first deploy. This script keeps them OUT of the zip.
# ─────────────────────────────────────────────────────────────────────────────
# Live server custom override files — NEVER include in zip.
# These contain user-modified schedule overrides saved directly on cPanel.
# Keeping these OUT of the zip guarantees that extracting a zip never overwrites live custom timings!
# NOTE: admin_doctors_baseline.json and doctors_baseline.json ARE INCLUDED so all 161 doctors are always present.
PROTECTED_DATA_FILES = {
    'doctor_overrides.json',
    '.permanent_vault_overrides.json',
    'studio_content.json',
    '.permanent_vault_studio.json',
    'cms_content.json',
}

public_api = r"D:\raazi\raazi-platform\public\api"
out_api = r"D:\raazi\raazi-platform\out\api"
if os.path.exists(public_api):
    for root, dirs, files in os.walk(public_api):
        rel = os.path.relpath(root, public_api)
        dest_dir = os.path.join(out_api, rel)
        os.makedirs(dest_dir, exist_ok=True)
        for f in files:
            # Skip live data files — they must NEVER be overwritten on the server
            is_data_dir = 'data' in rel.split(os.sep)
            if is_data_dir and f in PROTECTED_DATA_FILES:
                print(f"  [PROTECTED] Skipping live data file from copy: {os.path.join(rel, f)}")
                continue
            src_f = os.path.join(root, f)
            dest_f = os.path.join(dest_dir, f)
            shutil.copy2(src_f, dest_f)
print("Synchronized public/api to out/api (live data files excluded).")

print("Collecting all files in out/ ...")
all_files = []
for root, dirs, files in os.walk(out_dir):
    for file in files:
        if file.endswith('.zip'):
            continue
        full_path = os.path.join(root, file)
        rel_path = os.path.relpath(full_path, out_dir).replace('\\', '/')
        # Double-check: skip any live data files that might have slipped through
        is_in_data = 'api/data' in rel_path
        if is_in_data and file in PROTECTED_DATA_FILES:
            print(f"  [PROTECTED] Excluding live data file from zip: {rel_path}")
            continue
        all_files.append((full_path, rel_path))

print(f"Total files to archive: {len(all_files)}")

for zp in [zip_path, parent_zip_path, out_cpanel_zip, out_static_zip]:
    if os.path.exists(zp):
        try: os.remove(zp)
        except: pass

STORED_EXTS = {'.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.mp4', '.pdf', '.woff2', '.ttf', '.otf', '.gz'}

def prepare_entry(item):
    full_path, rel_path = item
    ext = os.path.splitext(full_path)[1].lower()
    with open(full_path, 'rb') as f:
        data = f.read()
    st = os.stat(full_path)
    dt = time.localtime(st.st_mtime)[:6]
    zinfo = zipfile.ZipInfo(rel_path, dt)
    zinfo.external_attr = 0o644 << 16
    is_stored = ext in STORED_EXTS
    if is_stored:
        zinfo.compress_type = zipfile.ZIP_STORED
        comp_data = data
    else:
        zinfo.compress_type = zipfile.ZIP_DEFLATED
        comp_data = data
    zinfo.file_size = len(data)
    zinfo.CRC = zipfile.crc32(data) & 0xffffffff
    return zinfo, comp_data, is_stored

print("Reading and pre-processing all files in parallel (16 threads)...")
t_read = time.time()
with ThreadPoolExecutor(max_workers=16) as pool:
    entries = list(pool.map(prepare_entry, all_files))
print(f"Parallel read and CRC completed in {time.time() - t_read:.2f}s")

print(f"Writing entries to {zip_path}...")
t_write = time.time()
with zipfile.ZipFile(zip_path, "w") as zf:
    for zinfo, data, is_stored in entries:
        if is_stored:
            zf.writestr(zinfo, data)
        else:
            # writestr compresses with compresslevel=1 when ZIP_DEFLATED is set
            zf.writestr(zinfo, data, compresslevel=1)

print(f"ZIP write completed in {time.time() - t_write:.2f}s")
print(f"Total archive creation: {time.time() - t0:.2f}s")

print(f"Duplicating to client locations...")
shutil.copyfile(zip_path, parent_zip_path)
shutil.copyfile(zip_path, out_cpanel_zip)
shutil.copyfile(zip_path, out_static_zip)

size_mb = os.path.getsize(zip_path) / (1024 * 1024)
print(f"✅ Archive complete: {size_mb:.2f} MB across all target paths!")
