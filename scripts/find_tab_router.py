with open('src/components/admin/WebsiteContentStudio.tsx', 'r', encoding='utf-8') as f:
    s = f.read()

target = "{activeTab === 'careers' && ("
idx = s.find(target)
if idx != -1:
    line = s[:idx].count('\n') + 1
    print(f"Tab careers found at character {idx}, line {line}")
else:
    print("Tab careers not found!")

