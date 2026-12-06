import os, re, time

new_v = f"v={int(time.time() * 1000)}"
print(f"Applying new cache-buster: {new_v}")

out_dir = 'raazi-platform/out'
html_count = 0
replacements = 0

for root, dirs, files in os.walk(out_dir):
    for f in files:
        if f.endswith('.html'):
            html_count += 1
            fpath = os.path.join(root, f)
            with open(fpath, 'r', encoding='utf-8') as fp:
                content = fp.read()
            
            # replace ?v=\d+ with new_v
            new_content, count = re.subn(r'\?v=\d+', f'?{new_v}', content)
            if count > 0:
                with open(fpath, 'w', encoding='utf-8') as fp:
                    fp.write(new_content)
                replacements += count

print(f"Updated {html_count} HTML files, replaced {replacements} cache-buster query parameters to ?{new_v}!")
