with open('raazi-platform/out/_next/static/chunks/app/%5Blocale%5D/doctors/page.js', 'rb') as f:
    data = f.read()

pos = data.find(b'function resolveDailyDoctorSchedule')
if pos == -1:
    pos = data.find(b'resolveDailyDoctorSchedule')

print('resolveDailyDoctorSchedule at:', pos)
if pos != -1:
    print(data[pos:pos+1500].decode('utf-8', errors='ignore'))
