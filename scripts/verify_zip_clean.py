import zipfile
import re

zip_path = 'raazi-platform/out/raazi-production-cpanel.zip'
with zipfile.ZipFile(zip_path, 'r') as z:
    html = z.read('doctors.html').decode('utf-8')

pattern_en = re.compile(r'<span class="font-medium text-zinc-700 dark:text-zinc-300">([^<]+)</span></div><div class="text-\[11px\][^"]*">([^<]+)</div>')

matches = pattern_en.findall(html)
redundant = [m for m in matches if ' · ' in m[0] and not ('|' in m[0])]

print(f'Total doctors checked in zip doctors.html: {len(matches)}')
print(f'Redundant day cards in zip: {len(redundant)}')

idx_rehman = html.find('Dr Abdul Rehman PT</h3>')
if idx_rehman != -1:
    print('Abdul Rehman PT in zip:\n', html[idx_rehman:idx_rehman+500])

idx_adnan = html.find('Dr Adnan Qadir</h3>')
if idx_adnan != -1:
    print('\nAdnan Qadir in zip:\n', html[idx_adnan:idx_adnan+500])
