import os
import zipfile
import shutil

out_dir = r"d:\raazi\raazi-platform\out"
dest_zip = r"d:\raazi\raazi-static-export.zip"
dest_zip_platform = r"d:\raazi\raazi-platform\raazi-static-export.zip"

print(f"Creating zip from contents of: {out_dir}")

if os.path.exists(dest_zip):
    try:
        os.remove(dest_zip)
    except Exception:
        pass

if os.path.exists(dest_zip_platform):
    try:
        os.remove(dest_zip_platform)
    except Exception:
        pass

PROTECTED_DATA_FILES = {
    'doctor_overrides.json',
    '.permanent_vault_overrides.json',
    'studio_content.json',
    '.permanent_vault_studio.json',
    'cms_content.json',
}

with zipfile.ZipFile(dest_zip, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as zipf:
    for root, dirs, files in os.walk(out_dir):
        for file in files:
            if file in PROTECTED_DATA_FILES or 'override' in file.lower() or 'vault' in file.lower() or 'studio_content' in file.lower():
                rel_check = os.path.relpath(os.path.join(root, file), out_dir).replace('\\', '/')
                if 'api/data' in rel_check:
                    print(f"  [PROTECTED] Skipping live data file: {rel_check}")
                    continue
            full_path = os.path.join(root, file)
            # relative path from inside out_dir so out folder itself is NOT included
            rel_path = os.path.relpath(full_path, out_dir)
            zipf.write(full_path, rel_path)

shutil.copy2(dest_zip, dest_zip_platform)

size_mb = os.path.getsize(dest_zip) / (1024 * 1024)
print(f"✅ Successfully created ZIP ({size_mb:.2f} MB)")
print(f"Location 1: {dest_zip}")
print(f"Location 2: {dest_zip_platform}")

