import zipfile, re

with zipfile.ZipFile(r'D:\raazi\raazi-platform\out\raazi-production-cpanel.zip', 'r') as zf:
    html = zf.read('doctors.html').decode('utf-8')
    scripts = [s for s in re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', html) if 'page.js' in s]
    print('Doctors page script tags in zip:')
    for s in scripts:
        print(' -', s)
