import zipfile

with zipfile.ZipFile('raazi-platform/out/raazi-production-cpanel.zip', 'r') as z:
    html = z.read('doctors.html').decode('utf-8')

idx1 = html.find('Dr Abdul Rehman PT</h3>')
idx2 = html.find('Dr Adnan Qadir</h3>')

print("=== ABDUL REHMAN PT IN ZIP ===")
print(html[idx1:idx1+800])
print("\n=== ADNAN QADIR IN ZIP ===")
print(html[idx2:idx2+800])
