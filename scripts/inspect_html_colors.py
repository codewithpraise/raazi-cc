with open('raazi-platform/out/doctors.html', 'r', encoding='utf-8') as f:
    html = f.read()

idx = html.find('Dr Abdul Rehman PT')
idx2 = html.find('Dr Abdul Rehman PT', idx + 1)
idx3 = html.find('Dr Abdul Rehman PT', idx2 + 1)
print(html[idx3+400:idx3+900])
