with open('raazi-platform/out/_next/static/chunks/app/%5Blocale%5D/doctors/page.js', 'r', encoding='utf-8') as fp:
    c = fp.read()

idx = c.find('function resolveDoctorScheduleForDate(')
print('Index:', idx)
if idx != -1:
    print(c[idx+7000:idx+11000])
