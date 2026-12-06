pages = ['doctors.html', 'about.html', 'contact.html', 'donate.html', 'legal/complaints.html', 'feedback.html']
for p in pages:
    full = 'd:/raazi/raazi-platform/out/' + p
    try:
        c = open(full, 'r', encoding='utf-8').read()
        has_new = '_tW7VBmukGm5Uzbghsnkt' in c
        has_old = '7oHNJTarBwtfvfa2UdC00' in c
        print(f'{p:25}: new_build={has_new}, old_build={has_old}')
    except Exception as e:
        print(f'{p:25}: {e}')
