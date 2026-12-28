import os
import io
import zipfile
import shutil
import time
import json
import concurrent.futures

root_dir = r"D:\raazi\raazi-platform"
out_dir = r"D:\raazi\raazi-platform\out"
platform_zip = r"D:\raazi\raazi-platform\raazi-static-export.zip"
root_zip = r"D:\raazi\raazi-static-export.zip"
out_cpanel_zip = r"D:\raazi\raazi-platform\out\raazi-production-cpanel.zip"
out_static_zip = r"D:\raazi\raazi-platform\out\raazi-static-export.zip"

# Auto-materialize protected out/api/data/.env.php from local .env.local / env vars (never tracked in git)
PROXY_ENV_KEYS = (
    "PAYLOAD_SECRET",
    "ADMIN_ACCESS_SECRET",
    "SUPER_ADMIN_PASSWORD",
    "SCHEDULE_MANAGER_PASSWORD",
    "SCHEDULE_MANAGER_PASSWORDS",
    "RECEPTION_PASSWORD",
    "RECEPTION_PASSWORDS",
    "STAGING_ADMIN_PASSWORD",
    "STAFF_TEST_KEY",
    "TEST_STAFF_PASSWORD",
    "DATABASE_URI",
    "NEON_HOST",
    "NEON_DB",
    "NEON_USER",
    "NEON_PASS",
    "NEON_PORT",
    "S3_BUCKET",
    "S3_ACCESS_KEY",
    "S3_ACCESS_KEY_ID",
    "S3_SECRET_KEY",
    "S3_SECRET_ACCESS_KEY",
    "S3_ENDPOINT",
    "S3_REGION",
    "BACKUP_ENCRYPTION_KEY",
)
local_env_vals = {}
for dotenv_name in (".env", ".env.local"):
    dotenv_path = os.path.join(root_dir, dotenv_name)
    if os.path.isfile(dotenv_path):
        with open(dotenv_path, "r", encoding="utf-8", errors="ignore") as ef:
            for raw_line in ef:
                s = raw_line.strip()
                if not s or s.startswith("#") or "=" not in s:
                    continue
                k, v = s.split("=", 1)
                k = k.strip()
                v = v.strip()
                if len(v) >= 2 and ((v[0] == '"' and v[-1] == '"') or (v[0] == "'" and v[-1] == "'")):
                    v = v[1:-1]
                if k in PROXY_ENV_KEYS and v:
                    local_env_vals[k] = v
for k in PROXY_ENV_KEYS:
    if k not in local_env_vals and os.environ.get(k):
        local_env_vals[k] = os.environ[k]

os.makedirs(os.path.join(out_dir, "api", "data"), exist_ok=True)
env_php_path = os.path.join(out_dir, "api", "data", ".env.php")
php_lines = ["<?php", "// Auto-generated from local .env.local for cPanel runtime (blocked by .htaccess)", "return ["]
for k in PROXY_ENV_KEYS:
    if k in local_env_vals:
        escaped_val = local_env_vals[k].replace("\\", "\\\\").replace("'", "\\'")
        php_lines.append(f"    '{k}' => '{escaped_val}',")
php_lines.append("];")
with open(env_php_path, "w", encoding="utf-8") as ep:
    ep.write("\n".join(php_lines) + "\n")

print("=================================================================")
print(" ALKHIDMAT RAAZI HOSPITAL: CPANEL / LITESPEED PRODUCTION ARCHIVER")
print("=================================================================")

# 1. Pre-clean previous zip files
for zp in [platform_zip, root_zip, out_cpanel_zip, out_static_zip]:
    if os.path.exists(zp):
        try:
            os.remove(zp)
            print(f"Cleaned previous zip: {os.path.basename(zp)}")
        except Exception as e:
            print(f"Warning removing {zp}: {e}")

# Live server dynamic override & runtime snapshot files — MUST BE PRESERVED ON CPANEL AND NOT OVERWRITTEN BY ZIP!
# Live staff custom timings, overrides, snapshots, baselines, and studio content are stored on cPanel in these files.
PROTECTED_DATA_FILES = {
    'doctor_overrides.json',
    '.permanent_vault_overrides.json',
    'authoritative_schedule_snapshot.json',
    '.permanent_vault_schedule_snapshot.json',
    'doctors_baseline.json',
    '.permanent_vault_public_baseline.json',
    'admin_doctors_baseline.json',
    'studio_content.json',
    '.permanent_vault_studio.json',
    'cms_content.json',
    'appointments_store.json',
    '.permanent_vault_appointments.json',
    'appointment_controls.json',
    '.permanent_vault_appointment_controls.json',
    'appointment_consultants_cfg.json',
    '.permanent_vault_consultants_cfg.json',
    'master_catalog.json',
    '.permanent_vault_master_catalog.json',
    'staff_accounts.json',
    '.permanent_vault_staff_accounts.json',
    'role_permissions.json',
    '.permanent_vault_role_permissions.json',
    'security_audit_log.json',
    '.permanent_vault_security_audit_log.json',
    'active_terminals.json',
    '.permanent_vault_active_terminals.json',
    '.schedule_io.lock',
    '.appointments_io.lock',
    '.neon_vault_checked.flag',
    '.last_backup_meta.json',
}

PROTECTED_DATA_DIRS = {
    '.schedule_backups',
    '.appointment_backups',
    '.raazi_persistent_vault',
}

STORED_EXTS = {'.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.mp4', '.pdf', '.woff2', '.ttf', '.otf', '.gz', '.html', '.js', '.css', '.json', '.map'}

# Unix permission masks
# Directory: 0o40755 (drwxr-xr-x)
UNIX_DIR_ATTR = 0o40755 << 16
# File: 0o100644 (-rw-r--r--)
UNIX_FILE_ATTR = 0o100644 << 16

# Track directories already added to zip
added_dirs = set()

t0 = time.time()
file_count = 0
dir_count = 0

print(f"\nCompressing {out_dir} into {platform_zip} (parallel read + buffered stream)...")
file_entries = []
for root, dirs, files in os.walk(out_dir):
    # Determine relative path from out_dir
    rel_dir = os.path.relpath(root, out_dir).replace('\\', '/')
    if rel_dir == '.':
        rel_dir = ''

    # Skip live runtime backup / external vault directories inside out/ so cPanel data is never touched
    dirs[:] = [
        d for d in dirs
        if d not in PROTECTED_DATA_DIRS and not (('api/data' in rel_dir or rel_dir.endswith('api/data')) and d in PROTECTED_DATA_DIRS)
    ]

    # Ensure directory entries are explicitly registered with 0755 permissions
    if rel_dir:
        dir_parts = rel_dir.split('/')
        accum = ''
        for part in dir_parts:
            accum = (accum + '/' + part).lstrip('/')
            dir_entry_name = accum + '/'
            if dir_entry_name not in added_dirs:
                added_dirs.add(dir_entry_name)
                dir_count += 1

    for f in files:
        # Skip any zip archives inside out/
        if f.endswith('.zip'):
            continue

        # Protect live server user override and studio files (skip from zip to prevent overwriting cPanel edits)
        full_path = os.path.join(root, f)
        rel_path = os.path.relpath(full_path, out_dir).replace('\\', '/')
        if 'api/data' in rel_path and f in PROTECTED_DATA_FILES:
            print(f"  [PROTECTED] Preserving live server data file (skipped from zip): {rel_path}")
            continue

        file_entries.append((rel_path, full_path, os.path.splitext(f)[1].lower()))

def _read_entry(item):
    rel_path, full_path, ext = item
    mtime = time.localtime(os.path.getmtime(full_path))[:6]
    with open(full_path, 'rb') as fp:
        return rel_path, ext, mtime, fp.read()

zip_buffer = io.BytesIO()
with zipfile.ZipFile(zip_buffer, "w", compresslevel=1) as zf:
    for dir_entry_name in sorted(added_dirs):
        d_info = zipfile.ZipInfo(dir_entry_name)
        d_info.external_attr = UNIX_DIR_ATTR
        zf.writestr(d_info, '')

    BATCH_SIZE = 240
    with concurrent.futures.ThreadPoolExecutor(max_workers=24) as pool:
        for start in range(0, len(file_entries), BATCH_SIZE):
            batch = file_entries[start:start + BATCH_SIZE]
            for rel_path, ext, mtime, file_bytes in pool.map(_read_entry, batch):
                f_info = zipfile.ZipInfo(rel_path)
                f_info.external_attr = UNIX_FILE_ATTR
                f_info.date_time = mtime
                f_info.compress_type = zipfile.ZIP_STORED if ext in STORED_EXTS else zipfile.ZIP_DEFLATED
                zf.writestr(f_info, file_bytes)
                file_count += 1
            if file_count % 240 == 0 or file_count == len(file_entries):
                print(f"  Buffered {file_count}/{len(file_entries)} files...", flush=True)

zip_bytes_view = zip_buffer.getbuffer()
print(f"Writing {len(zip_bytes_view)/(1024*1024):.2f} MB archive sequentially to disk...", flush=True)
with open(platform_zip, "wb", buffering=16 * 1024 * 1024) as out_fp:
    out_fp.write(zip_bytes_view)

print(f"\n✓ Master archive generated: {file_count} files, {dir_count} directories in {time.time()-t0:.1f}s.")

# Replicate to target zip locations
print("Replicating archives across deployment paths...", flush=True)
for replica_path in (root_zip, out_cpanel_zip, out_static_zip):
    with open(replica_path, "wb", buffering=16 * 1024 * 1024) as rep_fp:
        rep_fp.write(zip_bytes_view)
zip_bytes_view.release()
zip_buffer.close()

size_mb = os.path.getsize(platform_zip) / (1024 * 1024)
print(f"\n✓ Master Production Archive: {out_cpanel_zip} ({size_mb:.2f} MB)")
print(f"✓ Root Deployment Archive:   {root_zip} ({size_mb:.2f} MB)")

# ── Verification Check ──
print("\n--- Verifying Archive Integrity ---")
with zipfile.ZipFile(platform_zip, 'r') as zf:
    namelist = set(zf.namelist())
    
    # Dynamic check for css files
    has_css = any(n.startswith('_next/static/css/') and n.endswith('.css') for n in namelist)

    critical_checks = [
        ('.htaccess', True),
        ('sitemap.xml', True),
        ('robots.txt', True),
        ('index.html', True),
        ('about.html', True),
        ('contact.html', True),
        ('career.html', True),
        ('services.html', True),
        ('services/index.html', True),
        ('en/services.html', True),
        ('ur/services.html', True),
        ('ur/services/index.html', True),
        ('services/diagnostic-centre.html', True),
        ('services/pharmacy.html', True),
        ('services/radiology.html', True),
        ('e-services.html', True),
        ('e-services/index.html', True),
        ('departments.html', True),
        ('departments/index.html', True),
        ('doctors.html', True),
        ('doctors/index.html', True),
        ('doctor-timings.html', True),
        ('locations.html', True),
        ('news.html', True),
        ('emergency.html', True),
        ('donate.html', True),
        ('gallery.html', True),
        ('impact.html', True),
        ('management.html', True),
        ('patient-guide.html', True),
        ('licenses.html', True),
        ('search.html', True),
        ('appointments.html', True),
        ('appointments/manage/pass.html', True),
        ('ur/appointments/manage/pass.html', True),
        ('legal.html', True),
        ('clinical-reception-portal.html', True),
        ('portal/appointments/schedule.html', True),
        ('ur/portal/appointments.html', True),
        ('raazi-operations/login/index.html', True),
        ('raazi-operations/login.html', True),
        ('raazi-operations/schedule-manager/index.html', True),
        ('raazi-operations/schedule-manager.html', True),
        ('raazi-operations/content-studio/index.html', True),
        ('raazi-operations/content-studio.html', True),
        ('feedback.html', True),
        ('ur/feedback.html', True),
        ('legal/complaints.html', True),
        ('ur/legal/complaints.html', True),
        ('api/proxy.php', True),
        ('api/data/.htaccess', True),
        ('api/data/.env.php', True),
        ('api/data/default_doctors_seed.json', True),            # Immutable read-only admin seed in zip
        ('api/data/default_public_doctors_seed.json', True),     # Immutable read-only public seed in zip
        ('api/data/authoritative_schedule_snapshot.json', False),# MUST NOT be in zip (protected on cPanel)
        ('api/data/.permanent_vault_schedule_snapshot.json', False), # MUST NOT be in zip (protected on cPanel)
        ('api/data/doctors_baseline.json', False),               # MUST NOT be in zip (protected on cPanel)
        ('api/data/.permanent_vault_public_baseline.json', False),# MUST NOT be in zip (protected on cPanel)
        ('api/data/admin_doctors_baseline.json', False),         # MUST NOT be in zip (protected on cPanel)
        ('api/data/doctor_overrides.json', False),               # MUST NOT be in zip (protected on cPanel)
        ('api/data/.permanent_vault_overrides.json', False),     # MUST NOT be in zip (protected on cPanel)
        ('api/data/studio_content.json', False),                  # MUST NOT be in zip (protected on cPanel)
        ('api/data/.permanent_vault_studio.json', False),         # MUST NOT be in zip (protected on cPanel)
        ('api/data/appointments_store.json', False),              # MUST NOT be in zip (protected on cPanel)
        ('api/data/.permanent_vault_appointments.json', False),   # MUST NOT be in zip (protected on cPanel)
        ('api/data/appointment_controls.json', False),            # MUST NOT be in zip (protected on cPanel)
        ('api/data/.permanent_vault_appointment_controls.json', False),
        ('api/data/appointment_consultants_cfg.json', False),
        ('api/data/.permanent_vault_consultants_cfg.json', False),
        ('api/data/staff_accounts.json', False),                  # MUST NOT be in zip (hashed passwords on cPanel)
        ('api/data/.permanent_vault_staff_accounts.json', False),
        ('api/data/role_permissions.json', False),
        ('api/data/security_audit_log.json', False),
        ('admin/index.html', False),                              # MUST NOT be in zip (security)
    ]

    all_pass = True
    for entry, expected in critical_checks:
        present = entry in namelist
        status = "PASS" if present == expected else "FAIL"
        if status == "FAIL":
            all_pass = False
        print(f"  [{status}] {entry:48} (Expected: {'Present' if expected else 'Protected/Absent'}, Actual: {'Present' if present else 'Absent'})")

    # Verify permissions of sample directory and file
    sample_dir = zf.getinfo('raazi-operations/login/')
    dir_mode = oct(sample_dir.external_attr >> 16)
    sample_file = zf.getinfo('raazi-operations/login/index.html')
    file_mode = oct(sample_file.external_attr >> 16)
    print(f"\n  Directory Permission Mode: {dir_mode} (Expected: 0o40755 / rwxr-xr-x)")
    print(f"  File Permission Mode:      {file_mode} (Expected: 0o100644 / rw-r--r--)")

    sitemap_txt = zf.read('sitemap.xml').decode('utf-8', errors='ignore') if 'sitemap.xml' in namelist else ''
    robots_txt = zf.read('robots.txt').decode('utf-8', errors='ignore') if 'robots.txt' in namelist else ''
    seo_ok = (
        '<urlset' in sitemap_txt
        and 'https://alkhidmatraazi.com' in sitemap_txt
        and 'vercel.app' not in sitemap_txt.lower()
        and 'localhost:3000' not in sitemap_txt.lower()
        and 'https://alkhidmatraazi.com/sitemap.xml' in robots_txt
        and 'vercel.app' not in robots_txt.lower()
    )
    print(f"  [{'PASS' if seo_ok else 'FAIL'}] {'sitemap.xml & robots.txt domain verification':48} (Expected: https://alkhidmatraazi.com only)")
    if not seo_ok:
        all_pass = False

    if all_pass and has_css and dir_mode == '0o40755' and file_mode == '0o100644':
        print("\n🎉 ALL ARCHIVE INTEGRITY CHECKS PASSED PERFECTLY!")
    else:
        print(f"\n❌ ERROR: Archive integrity checks failed! (all_pass={all_pass}, has_css={has_css}, dir_mode={dir_mode}, file_mode={file_mode})")
        raise SystemExit(1)
