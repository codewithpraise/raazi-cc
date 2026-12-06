with open('raazi-platform/out/_next/static/chunks/app/%5Blocale%5D/doctors/page.js', 'rb') as f:
    data = f.read()

pos = data.find(b'weeklyTimingDisplay.split')
print('pos:', pos)
if pos != -1:
    print('Raw bytes:', data[pos-10:pos+80])
