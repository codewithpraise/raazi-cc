import re
import glob

pattern = re.compile(r'<span class="font-medium text-zinc-700 dark:text-zinc-300">([^<]+)</span></div><div class="text-\[11px\][^"]*">([^<]+)</div>')

with open('raazi-platform/out/doctors.html', 'r', encoding='utf-8') as fp:
    html = fp.read()

matches = pattern.findall(html)
print(f'Total doctors in out/doctors.html with weekly timing: {len(matches)}')
redundant_count = 0
for timing, days in matches:
    if ' · ' in timing:
        redundant_count += 1
        print(f"Timing line: {timing}  -->  Days line: {days}")

print(f"Total doctors with redundant days: {redundant_count}")
