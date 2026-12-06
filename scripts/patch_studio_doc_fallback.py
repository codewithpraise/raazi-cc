with open('src/components/admin/WebsiteContentStudio.tsx', 'r', encoding='utf-8') as f:
    c = f.read()

target = """                            <StudioImageEditor
                              value={(doc as any).photo || (doc as any).imageUrl || (doc as any).portraitUrl || null}
                              onChange={async (newUrl) => {
                                const updated = { ...doc, photo: newUrl, imageUrl: newUrl, portraitUrl: newUrl }
                                await persistDoctorImmediate(updated as any)
                              }}
                              aspect="avatar"
                              compact
                              label={`Photo for ${doc.name}`}
                            />"""

replacement = """                            <StudioImageEditor
                              value={(doc as any).photo || (doc as any).imageUrl || (doc as any).portraitUrl || null}
                              fallbackUrl={(doc.gender === 'female' || (doc.name && /misbah|ramlah|aisha|ayesha|fatima|saba|saima|fakhra|bushra|noshaba|zarqa|farhat|sadia|uzma|rabia|rabeea|amna|mariam|maryam|shazia|nighat|samina|tahira|sobia|shifa|lubna|sehar|maimoona|arooba|beenish|amara|naima|farukh|farzana|fouzia|fauzia|shaista|shaiza|tayaba|tayyaba|sidra|umaira|zohra|madiha|raffia|nahid|nida|qurat|kiran|farah|farha|hina|javaria|naila|mudassira|nazish|nabila|humaira|sajida|rukhsana|saleha|madeeha|ruwaida|afia|shehzadi|kanwal|jabeen|shaheen/i.test(doc.name)) || (doc.slug && /misbah|ramlah|qurat/i.test(doc.slug))) ? '/media/doctors/portraits-normalized/female-demi.webp' : '/media/doctors/portraits-normalized/male-demi.webp'}
                              onChange={async (newUrl) => {
                                const updated = { ...doc, photo: newUrl, imageUrl: newUrl, portraitUrl: newUrl }
                                await persistDoctorImmediate(updated as any)
                              }}
                              aspect="avatar"
                              compact
                              label={`Photo for ${doc.name}`}
                            />"""

target_norm = target.replace('\r\n', '\n')
c_norm = c.replace('\r\n', '\n')
if target_norm in c_norm:
    c_norm = c_norm.replace(target_norm, replacement.replace('\r\n', '\n'))
    with open('src/components/admin/WebsiteContentStudio.tsx', 'w', encoding='utf-8') as f:
        f.write(c_norm)
    print("Success adding fallbackUrl to doc list in WebsiteContentStudio")
else:
    print("Target not found")

