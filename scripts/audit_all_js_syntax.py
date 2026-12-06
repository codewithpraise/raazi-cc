import os, subprocess

out_dir = 'raazi-platform/out'
total_js = 0
errors = 0

for root, dirs, files in os.walk(out_dir):
    for f in files:
        if f.endswith('.js'):
            total_js += 1
            fpath = os.path.join(root, f)
            res = subprocess.run(['node', '-c', fpath], capture_output=True, text=True)
            if res.returncode != 0:
                print(f'✗ ERROR in {fpath}:')
                print(res.stderr[:200])
                errors += 1

print(f'\nChecked {total_js} JS files. Errors found: {errors}')
if errors == 0:
    print('🎉 100% OF ALL JS CHUNKS PASS NODE.JS SYNTAX VALIDATION!')
