with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    c = f.read()

# Replace qurat-ul-ain-peads
old_peads = """"id": "doc-qurat-ul-ain-peads",
    "slug": "qurat-ul-ain-peads",
    "name": "Dr Qurat Ul Ain",
    "nameUrdu": "ڈاکٹر قرۃ العین",
    "department": "Pediatrics & Neonatal Intensive Care (NICU)",
    "departmentUr": "شعبہ اطفال و نوزائیدہ انتہائی نگہداشت (این آئی سی یو)",
    "departmentSlug": "pediatrics-nicu",
    "designation": "Consultant",
    "designationUr": "کنسلٹنٹ",
    "qualification": "MBBS, FCPS (Peads)",
    "qualifications": "MBBS, FCPS (Peads)",
    "specialty": "Pediatrics & Neonatal Intensive Care (NICU)",
    "specialtyUr": "شعبہ اطفال و نوزائیدہ انتہائی نگہداشت (این آئی سی یو)",
    "cleanName": "Qurat Ul Ain",
    "displayName": "Dr Qurat Ul Ain",
    "displayNameUr": "ڈاکٹر قرۃ العین",
    "displaySpecialty": "Pediatrics & Neonatal Intensive Care (NICU)",
    "displaySpecialtyUr": "شعبہ اطفال و نوزائیدہ انتہائی نگہداشت (این آئی سی یو)",
    "displayQualification": "MBBS, FCPS (Peads)",
    "displayLocationCode": "Raazi 2",
    "displayLocationName": "Alkhidmat Raazi Polyclinic II (Raazi 2)",
    "displayLocationNameUr": "الخدمت راضی پولی کلینک ۲ (راضی ۲)",
    "mapUrl": "https://maps.app.goo.gl/DWWbaXn71ARS9cET6?g_st=aw",
    "hasImage": false,
    "imageUrl": null,
    "cardImageUrl": null,"""

new_peads = """"id": "doc-qurat-ul-ain-peads",
    "slug": "qurat-ul-ain-peads",
    "name": "Dr Qurat Ul Ain",
    "nameUrdu": "ڈاکٹر قرۃ العین",
    "department": "Pediatrics & Neonatal Intensive Care (NICU)",
    "departmentUr": "شعبہ اطفال و نوزائیدہ انتہائی نگہداشت (این آئی سی یو)",
    "departmentSlug": "pediatrics-nicu",
    "designation": "Consultant",
    "designationUr": "کنسلٹنٹ",
    "qualification": "MBBS, FCPS (Peads)",
    "qualifications": "MBBS, FCPS (Peads)",
    "specialty": "Pediatrics & Neonatal Intensive Care (NICU)",
    "specialtyUr": "شعبہ اطفال و نوزائیدہ انتہائی نگہداشت (این آئی سی یو)",
    "cleanName": "Qurat Ul Ain",
    "displayName": "Dr Qurat Ul Ain",
    "displayNameUr": "ڈاکٹر قرۃ العین",
    "displaySpecialty": "Pediatrics & Neonatal Intensive Care (NICU)",
    "displaySpecialtyUr": "شعبہ اطفال و نوزائیدہ انتہائی نگہداشت (این آئی سی یو)",
    "displayQualification": "MBBS, FCPS (Peads)",
    "displayLocationCode": "Raazi 2",
    "displayLocationName": "Alkhidmat Raazi Polyclinic II (Raazi 2)",
    "displayLocationNameUr": "الخدمت راضی پولی کلینک ۲ (راضی ۲)",
    "mapUrl": "https://maps.app.goo.gl/DWWbaXn71ARS9cET6?g_st=aw",
    "hasImage": true,
    "imageUrl": "/media/doctors/portraits/dr-qurat-ul-ain-pead.webp",
    "cardImageUrl": "/media/doctors/cards/dr-qurat-ul-ain-card.jpg","""

old_peads_port = """"contactPhone": "051 111 122 333",
    "verified": true,
    "portraitUrl": null,
    "gender": "female","""

new_peads_port = """"contactPhone": "051 111 122 333",
    "verified": true,
    "portraitUrl": "/media/doctors/portraits/dr-qurat-ul-ain-pead.webp",
    "gender": "female","""

# Replace qurat-ul-ain-radiology
old_radio = """"id": "doc-qurat-ul-ain-radiology",
    "slug": "qurat-ul-ain-radiology",
    "name": "Dr Qurat Ul Ain",
    "nameUrdu": "ڈاکٹر قرۃ العین",
    "department": "Radiology & Diagnostic Imaging",
    "departmentUr": "شعبہ ریڈیالوجی و تشخیصی امیجنگ",
    "departmentSlug": "radiology",
    "designation": "Consultant",
    "designationUr": "کنسلٹنٹ",
    "qualification": "MBBS, FCPS (Radiology)",
    "qualifications": "MBBS, FCPS (Radiology)",
    "specialty": "Radiology & Diagnostic Imaging",
    "specialtyUr": "شعبہ ریڈیالوجی و تشخیصی امیجنگ",
    "cleanName": "Qurat Ul Ain",
    "displayName": "Dr Qurat Ul Ain",
    "displayNameUr": "ڈاکٹر قرۃ العین",
    "displaySpecialty": "Radiology & Diagnostic Imaging",
    "displaySpecialtyUr": "شعبہ ریڈیالوجی و تشخیصی امیجنگ",
    "displayQualification": "MBBS, FCPS (Radiology)",
    "displayLocationCode": "Gyne Block",
    "displayLocationName": "Alkhidmat Raazi Gyne Block",
    "displayLocationNameUr": "الخدمت راضی گائنی بلاک",
    "mapUrl": "https://maps.app.goo.gl/6p3aNUvxty5GaCPUA?g_st=aw",
    "hasImage": false,
    "imageUrl": null,
    "cardImageUrl": null,"""

new_radio = """"id": "doc-qurat-ul-ain-radiology",
    "slug": "qurat-ul-ain-radiology",
    "name": "Dr Qurat Ul Ain",
    "nameUrdu": "ڈاکٹر قرۃ العین",
    "department": "Radiology & Diagnostic Imaging",
    "departmentUr": "شعبہ ریڈیالوجی و تشخیصی امیجنگ",
    "departmentSlug": "radiology",
    "designation": "Consultant",
    "designationUr": "کنسلٹنٹ",
    "qualification": "MBBS, FCPS (Radiology)",
    "qualifications": "MBBS, FCPS (Radiology)",
    "specialty": "Radiology & Diagnostic Imaging",
    "specialtyUr": "شعبہ ریڈیالوجی و تشخیصی امیجنگ",
    "cleanName": "Qurat Ul Ain",
    "displayName": "Dr Qurat Ul Ain",
    "displayNameUr": "ڈاکٹر قرۃ العین",
    "displaySpecialty": "Radiology & Diagnostic Imaging",
    "displaySpecialtyUr": "شعبہ ریڈیالوجی و تشخیصی امیجنگ",
    "displayQualification": "MBBS, FCPS (Radiology)",
    "displayLocationCode": "Gyne Block",
    "displayLocationName": "Alkhidmat Raazi Gyne Block",
    "displayLocationNameUr": "الخدمت راضی گائنی بلاک",
    "mapUrl": "https://maps.app.goo.gl/6p3aNUvxty5GaCPUA?g_st=aw",
    "hasImage": true,
    "imageUrl": "/media/doctors/portraits/dr-qurat-ul-ain-radiologist.webp",
    "cardImageUrl": "/media/doctors/cards/dr-qurat-ul-ain-radio-card.jpg","""

old_radio_port = """"contactPhone": "051 111 122 333",
    "verified": true,
    "portraitUrl": null,
    "gender": "female",
    "opdSchedule": [
      {
        "days": [
          "mon",
          "tue",
          "wed",
          "thu",
          "fri",
          "sat"
        ],
        "timings": "01:30 PM - 04:30 PM",
        "timingsUrdu": "01:30 PM - 04:30 PM",
        "startTime": "01:30 PM",
        "endTime": "04:30 PM",
        "room": "Radiology Department"
      }
    ]"""

new_radio_port = """"contactPhone": "051 111 122 333",
    "verified": true,
    "portraitUrl": "/media/doctors/portraits/dr-qurat-ul-ain-radiologist.webp",
    "gender": "female",
    "opdSchedule": [
      {
        "days": [
          "mon",
          "tue",
          "wed",
          "thu",
          "fri",
          "sat"
        ],
        "timings": "01:30 PM - 04:30 PM",
        "timingsUrdu": "01:30 PM - 04:30 PM",
        "startTime": "01:30 PM",
        "endTime": "04:30 PM",
        "room": "Radiology Department"
      }
    ]"""

c_norm = c.replace('\r\n', '\n')
old_peads_norm = old_peads.replace('\r\n', '\n')
new_peads_norm = new_peads.replace('\r\n', '\n')
old_peads_port_norm = old_peads_port.replace('\r\n', '\n')
new_peads_port_norm = new_peads_port.replace('\r\n', '\n')

old_radio_norm = old_radio.replace('\r\n', '\n')
new_radio_norm = new_radio.replace('\r\n', '\n')
old_radio_port_norm = old_radio_port.replace('\r\n', '\n')
new_radio_port_norm = new_radio_port.replace('\r\n', '\n')

c_norm = c_norm.replace(old_peads_norm, new_peads_norm)
c_norm = c_norm.replace(old_peads_port_norm, new_peads_port_norm)
c_norm = c_norm.replace(old_radio_norm, new_radio_norm)
c_norm = c_norm.replace(old_radio_port_norm, new_radio_port_norm)

with open('src/lib/data/doctors.ts', 'w', encoding='utf-8') as f:
    f.write(c_norm)

print("Restored original doctor images in doctors.ts")

