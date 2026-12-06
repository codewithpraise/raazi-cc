import re

pattern = re.compile(r'<span class="font-medium text-zinc-700 dark:text-zinc-300">([^<]+)</span></div><div class="text-\[11px\][^"]*">([^<]+)</div>')

with open('raazi-platform/out/doctors.html', 'r', encoding='utf-8') as fp:
    html = fp.read()

matches = pattern.findall(html)
print(f'Testing on {len(matches)} matches:')
for timing, days in matches[:10]:
    if ' · ' in timing:
        cleaned_timing = ' · '.join(timing.split(' · ')[1:])
        print(f'BEFORE: Line 1: [OPD: {timing}]  |  Line 2: [{days}]')
        print(f'AFTER:  Line 1: [OPD: {cleaned_timing}]  |  Line 2: [{days}]')
        print('-'*50)
