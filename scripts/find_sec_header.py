with open('src/components/admin/WebsiteContentStudio.tsx', 'r', encoding='utf-8') as f:
    s = f.read()

idx = s.find('id="sec-header"')
if idx != -1:
    line = s[:idx].count('\n') + 1
    print(f"sec-header at line {line}")
    sub = s[idx:idx+4000]
    sub_idx = sub.find('Navigation Buttons Row')
    if sub_idx != -1:
        print("Navigation Buttons Row found around line:", line + sub[:sub_idx].count('\n'))
        print(sub[sub_idx:sub_idx+600])

