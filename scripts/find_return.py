with open('src/components/admin/WebsiteContentStudio.tsx', 'r', encoding='utf-8') as f:
    s = f.read()

target = 'return (\n    <div className="fixed inset-0 w-full h-screen'
idx = s.find(target)
if idx != -1:
    line = s[:idx].count('\n') + 1
    print(f"Target found at character {idx}, line {line}")
else:
    print("Target not found!")
    # Look for similar
    for match in re.finditer(r'return \(\s*<div className="fixed inset-0', s):
        print("Found regex match at line:", s[:match.start()].count('\n') + 1)

