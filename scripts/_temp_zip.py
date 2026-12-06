
import os
import zipfile
import shutil

out_dir = r"d:\\raazi\\raazi-platform\\out"
zip_path = r"d:\\raazi\\raazi-platform\\raazi-static-export.zip"
parent_zip_path = r"d:\\raazi\\raazi-static-export.zip"
out_cpanel_zip = r"d:\\raazi\\raazi-platform\\out\\raazi-production-cpanel.zip"
out_static_zip = r"d:\\raazi\\raazi-platform\\out\\raazi-static-export.zip"

for zp in [zip_path, parent_zip_path, out_cpanel_zip, out_static_zip]:
    if os.path.exists(zp):
        try: os.remove(zp)
        except: pass

print(f"Compressing {out_dir} contents into {zip_path}...")
STORED_EXTS = {'.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.mp4', '.pdf', '.woff2', '.ttf', '.otf', '.gz'}

PROTECTED_DATA_FILES = {
    'doctor_overrides.json',
    '.permanent_vault_overrides.json',
    'studio_content.json',
    '.permanent_vault_studio.json',
    'cms_content.json',
}

count = 0
with zipfile.ZipFile(zip_path, "w") as zf:
    for root, dirs, files in os.walk(out_dir):
        for file in files:
            if file.endswith('.zip'):
                continue
            if file in PROTECTED_DATA_FILES:
                rel_check = os.path.relpath(os.path.join(root, file), out_dir).replace('\\', '/')
                if 'api/data' in rel_check:
                    print(f"  [PROTECTED] Skipping live data file from zip: {rel_check}")
                    continue
            full_path = os.path.join(root, file)
            rel_path = os.path.relpath(full_path, out_dir).replace('\\', '/')
            ext = os.path.splitext(file)[1].lower()
            if ext in STORED_EXTS:
                zf.write(full_path, rel_path, compress_type=zipfile.ZIP_STORED)
            else:
                zf.write(full_path, rel_path, compress_type=zipfile.ZIP_DEFLATED, compresslevel=1)
            count += 1
            if count % 200 == 0:
                print(f"Compressed {count} files...", flush=True)

print(f"✓ Master archive written successfully ({count} files)!")
print(f"Copying to {parent_zip_path}...", flush=True)
shutil.copyfile(zip_path, parent_zip_path)
print(f"Copying to {out_cpanel_zip}...", flush=True)
shutil.copyfile(zip_path, out_cpanel_zip)
print(f"Copying to {out_static_zip}...", flush=True)
shutil.copyfile(zip_path, out_static_zip)

size_mb = os.path.getsize(zip_path) / (1024 * 1024)
print(f"ALL DONE! Production zip size: {size_mb:.2f} MB")
