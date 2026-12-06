# Python script to safely add Dr Rukhsana Afridi and update Doctor interface

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update Doctor interface
old_interface = """  isHOD?: boolean
  isOtOnly?: boolean
  isOnCall?: boolean"""

new_interface = """  isHOD?: boolean
  isOtOnly?: boolean
  isOnCall?: boolean
  isVisitingSurgeon?: boolean
  visitingNote?: string
  visitingNoteUr?: string"""

if old_interface in content:
    content = content.replace(old_interface, new_interface, 1)
    print("Updated Doctor interface successfully.")
else:
    print("Interface chunk not found directly, checking CRLF...")
    old_interface_crlf = old_interface.replace('\n', '\r\n')
    new_interface_crlf = new_interface.replace('\n', '\r\n')
    if old_interface_crlf in content:
        content = content.replace(old_interface_crlf, new_interface_crlf, 1)
        print("Updated Doctor interface with CRLF successfully.")

# 2. Add Dr Rukhsana Afridi before closing of RAW_DOCTORS
old_end = """    "verified": true,
    "portraitUrl": "/media/doctors/portraits/dr-zeeshan-qadeer-urologist.webp"
  }
];"""

rukhsana_json = """    "verified": true,
    "portraitUrl": "/media/doctors/portraits/dr-zeeshan-qadeer-urologist.webp"
  },
  {
    "id": "doc-dr-rukhsana-afridi",
    "slug": "dr-rukhsana-afridi",
    "displayName": "Dr Rukhsana Afridi",
    "displayNameEn": "Dr Rukhsana Afridi",
    "displayNameUr": "ڈاکٹر رخسانہ آفریدی",
    "displaySpecialty": "Obstetrics & Gynaecology",
    "displaySpecialtyEn": "Obstetrics & Gynaecology",
    "displaySpecialtyUr": "شعبہ امراض نسواں و زچگی",
    "displayQualification": "M.B.B.S, F.C.P.S, (OBS & Gynaecology)",
    "displayDays": "On-Call / Visiting Surgeon",
    "displayDaysEn": "On-Call / Visiting Surgeon",
    "displayDaysUr": "آن کال / وزیٹنگ سرجن",
    "displayTimings": "OT Schedule Only",
    "displayTimingsEn": "OT Schedule Only",
    "displayTimingsUr": "صرف او ٹی شیڈول",
    "displayLocationCode": "R-5",
    "displayLocationName": "Alkhidmat Raazi Gyne Block",
    "displayLocationNameUr": "الخدمت راضی گائنی بلاک",
    "mapUrl": "https://maps.app.goo.gl/6p3aNUvxty5GaCPUA?g_st=aw",
    "hasImage": false,
    "imageUrl": "/media/doctors/portraits/consultant-avatar.webp",
    "cardImageUrl": null,
    "specialtyStatus": "approved",
    "scheduleStatus": "approved",
    "locationStatus": "confirmed_mapped",
    "activeStatus": "active",
    "isHOD": false,
    "isOtOnly": true,
    "isOnCall": true,
    "isVisitingSurgeon": true,
    "visitingNote": "Visiting Surgeon — OT only",
    "visitingNoteUr": "وزیٹنگ سرجن — صرف او ٹی",
    "name": "Dr Rukhsana Afridi",
    "nameEn": "Dr Rukhsana Afridi",
    "nameUr": "ڈاکٹر رخسانہ آفریدی",
    "cleanName": "Rukhsana Afridi",
    "specialty": "Obstetrics & Gynaecology",
    "specialtyEn": "Obstetrics & Gynaecology",
    "specialtyUr": "شعبہ امراض نسواں و زچگی",
    "department": "Obstetrics & Gynaecology",
    "departmentEn": "Obstetrics & Gynaecology",
    "departmentUr": "شعبہ امراض نسواں و زچگی",
    "departmentSlug": "gynaecology",
    "facilitySlug": "main-hospital",
    "qualification": "M.B.B.S, F.C.P.S, (OBS & Gynaecology)",
    "qualifications": "M.B.B.S, F.C.P.S, (OBS & Gynaecology)",
    "days": "On-Call / Visiting Surgeon",
    "daysEn": "On-Call / Visiting Surgeon",
    "daysUr": "آن کال / وزیٹنگ سرجن",
    "timings": "OT Schedule Only",
    "timingsEn": "OT Schedule Only",
    "timingsUr": "صرف او ٹی شیڈول",
    "scheduleEn": "Visiting Surgeon — OT only",
    "scheduleUr": "وزیٹنگ سرجن — صرف او ٹی",
    "blockCode": "R-5",
    "blockName": "Alkhidmat Raazi Gyne Block",
    "blockNameUr": "الخدمت راضی گائنی بلاک",
    "locationBlockEn": "R-5 · Alkhidmat Raazi Gyne Block",
    "locationBlockUr": "R-5 · الخدمت راضی گائنی بلاک",
    "locationEn": "R-5 · Alkhidmat Raazi Gyne Block · Alkhidmat Raazi Hospital",
    "locationUr": "R-5 · الخدمت راضی گائنی بلاک · الخدمت راضی ہسپتال",
    "designation": "Visiting Consultant Surgeon",
    "designationEn": "Visiting Consultant Surgeon",
    "designationUr": "وزیٹنگ کنسلٹنٹ سرجن",
    "contactPhone": "051 111 122 333",
    "verified": true,
    "portraitUrl": "/media/doctors/portraits/consultant-avatar.webp",
    "pmdcNumber": "15074-N"
  }
];"""

if old_end in content:
    content = content.replace(old_end, rukhsana_json, 1)
    print("Added Dr Rukhsana Afridi with LF.")
else:
    old_end_crlf = old_end.replace('\n', '\r\n')
    rukhsana_json_crlf = rukhsana_json.replace('\n', '\r\n')
    if old_end_crlf in content:
        content = content.replace(old_end_crlf, rukhsana_json_crlf, 1)
        print("Added Dr Rukhsana Afridi with CRLF.")

with open('src/lib/data/doctors.ts', 'w', encoding='utf-8') as f:
    f.write(content)

print("doctors.ts saved.")
