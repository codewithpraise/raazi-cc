with open('src/components/admin/WebsiteContentStudio.tsx', 'r', encoding='utf-8') as f:
    c = f.read()

import re

# Look for studio tabs list
match = re.search(r'const STUDIO_TABS\s*=\s*\[(.*?)\];', c, re.DOTALL)
if match:
    print('STUDIO_TABS:')
    print(match.group(1))

# Look for public pages sub tabs
match2 = re.search(r'publicPagesActiveSubTab.*?===.*?([a-zA-Z0-9_-]+)', c)
subtabs = re.findall(r'publicPagesActiveSubTab\s*===\s*[\'"]([a-zA-Z0-9_-]+)[\'"]', c)
print('Public pages sub tabs:', set(subtabs))

