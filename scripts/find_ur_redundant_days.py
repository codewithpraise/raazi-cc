import re

pattern = re.compile(r'<span class="font-medium text-zinc-700 dark:text-zinc-300 font-urdu">([^<]+)</span></div><div class="text-\[11px\][^"]*font-urdu[^"]*">([^<]+)</div>')

with open('raazi-platform/out/ur/doctors.html', 'r', encoding='utf-8') as fp:
    html = fp.read()

matches = pattern.findall(html)
print(f'Total doctors in out/ur/doctors.html with weekly timing: {len(matches)}')
for timing, days in matches[:10]:
    print(f"Timing line: {timing}  -->  Days line: {days}")
