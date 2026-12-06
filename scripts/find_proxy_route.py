with open("raazi-platform/public/api/proxy.php", "r", encoding="utf-8") as f:
    php = f.read()

idx = php.find("public/doctors")
while idx != -1:
    print("Found 'public/doctors' at", idx)
    print(php[idx-50:idx+300])
    idx = php.find("public/doctors", idx + 1)
