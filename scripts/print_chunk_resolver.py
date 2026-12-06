with open('raazi-platform/out/_next/static/chunks/app/%5Blocale%5D/doctors/page.js', 'rb') as f:
    data = f.read()

pos = 4700500
print(data[pos:pos+1500].decode('utf-8', errors='ignore'))
