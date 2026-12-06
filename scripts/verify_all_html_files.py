import re

files = [
    'raazi-platform/out/index.html',
    'raazi-platform/out/ur/index.html',
    'raazi-platform/out/doctors/index.html',
    'raazi-platform/out/ur/doctors/index.html',
]

pattern_en = re.compile(r'<span class="font-medium text-zinc-700 dark:text-zinc-300">([^<]+)</span></div><div class="text-\[11px\][^"]*">([^<]+)</div>')
pattern_ur = re.compile(r'<span class="font-medium text-zinc-700 dark:text-zinc-300 font-urdu">([^<]+)</span></div><div class="text-\[11px\][^"]*font-urdu[^"]*">([^<]+)</div>')

for f in files:
    with open(f, 'r', encoding='utf-8') as fp:
        c = fp.read()
    m_en = [m for m in pattern_en.findall(c) if ' · ' in m[0] and not ('|' in m[0])]
    m_ur = [m for m in pattern_ur.findall(c) if ' · ' in m[0] and not ('|' in m[0])]
    print(f"{f}: remaining redundant EN: {len(m_en)}, UR: {len(m_ur)}")
