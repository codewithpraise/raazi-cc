import os

replacement = b'children: (schedule.weeklyTimingDisplay ?'

for root, dirs, files in os.walk('raazi-platform/out/_next/static/chunks'):
    for fname in files:
        if not fname.endswith('.js'): continue
        fpath = os.path.join(root, fname)
        with open(fpath, 'rb') as fp:
            b = fp.read()
        if replacement in b:
            pos = 0
            while True:
                idx = b.find(replacement, pos)
                if idx == -1: break
                print(f'{fpath} at {idx}:')
                print(b[max(0, idx-100):idx+300].decode('utf-8', errors='ignore'))
                print('='*50)
                pos = idx + 1
