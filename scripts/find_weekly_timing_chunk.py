with open('raazi-platform/out/_next/static/chunks/app/%5Blocale%5D/doctors/page.js', 'rb') as f:
    data = f.read()

curr = 0
while True:
    p = data.find(b'weeklyTimingDisplay', curr)
    if p == -1: break
    print(f'Occur at {p}:')
    print(data[max(0, p-60):p+140].decode('utf-8', errors='ignore'))
    print('---')
    curr = p + 1
