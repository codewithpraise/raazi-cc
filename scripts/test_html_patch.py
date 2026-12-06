import re

# Read doctors.html
with open('raazi-platform/out/doctors.html', 'r', encoding='utf-8') as fp:
    html = fp.read()

# Pattern for weekly timing line:
# <span class="font-medium text-zinc-700 dark:text-zinc-300">DayPrefix · Time</span>
pattern = re.compile(r'(<span class="font-medium text-zinc-700 dark:text-zinc-300(?:\s+font-urdu)?">)(?:[^<·]+?)\s*·\s*([^<]+</span></div><div class="text-\[11px\])')

new_html, count = pattern.subn(r'\1\2', html)
print(f"Replacements made in doctors.html: {count}")

# Verify with our check script
check_pattern = re.compile(r'<span class="font-medium text-zinc-700 dark:text-zinc-300">([^<]+)</span></div><div class="text-\[11px\][^"]*">([^<]+)</div>')
remaining = [m for m in check_pattern.findall(new_html) if ' · ' in m[0]]
print(f"Remaining ' · ' in weekly timing in doctors.html: {len(remaining)}")
for m in remaining:
    print("  Remaining:", m)
