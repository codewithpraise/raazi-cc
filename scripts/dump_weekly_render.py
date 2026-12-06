with open('raazi-platform/out/_next/static/chunks/app/%5Blocale%5D/doctors/page.js', 'r', encoding='utf-8') as fp:
    c = fp.read()

idx = c.find('schedule.weeklyTimingDisplay')
while idx != -1:
    print('Match at', idx)
    print(c[idx-50:idx+200])
    print('='*50)
    idx = c.find('schedule.weeklyTimingDisplay', idx+1)
