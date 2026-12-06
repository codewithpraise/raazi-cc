with open('d:/raazi/raazi-platform/out/feedback.html', 'r', encoding='utf-8') as f:
    content = f.read()

import re
pushes = re.findall(r'self\.__next_f\.push\(\[(.*?)\]\)', content, re.DOTALL)
print('Push 1 full text:')
print(pushes[1])
