import os
import re
import time

timestamp = int(time.time() * 1000)
print(f"Applying cache buster query parameter ?v={timestamp} to all script and css tags...")

script_regex = re.compile(r'src="(/_next/static/[^"?]+)(?:\?v=[^"]*)?"')
link_css_regex = re.compile(r'href="(/_next/static/[^"?]+\.css)(?:\?v=[^"]*)?"')

modified_files = 0
for root, dirs, files in os.walk('raazi-platform/out'):
    for fname in files:
        if not fname.endswith('.html'):
            continue
        fpath = os.path.join(root, fname)
        try:
            with open(fpath, 'r', encoding='utf-8', errors='ignore') as fp:
                c = fp.read()
            orig = c
            c = script_regex.sub(rf'src="\1?v={timestamp}"', c)
            c = link_css_regex.sub(rf'href="\1?v={timestamp}"', c)
            if c != orig:
                with open(fpath, 'w', encoding='utf-8') as fp:
                    fp.write(c)
                modified_files += 1
        except Exception as e:
            print(f"Error on {fpath}: {e}")

print(f"Cache buster applied to {modified_files} HTML files with ?v={timestamp}")
