with open('src/components/admin/WebsiteContentStudio.tsx', 'r', encoding='utf-8') as f:
    s = f.read()

# 1. Fix handleMoveAboutSection
target1 = """  const handleMoveAboutSection = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1
    if (targetIdx < 0 || targetIdx >= aboutSections.length) return
    const updated = [...aboutSections]
    const temp = updated[index]
    updated[index] = updated[targetIdx]
    updated[targetIdx] = temp
    updated.forEach((s, idx) => { s.order = idx + 1 })
    setAboutSections(updated)
    saveToLocalStorage()
  }"""

fix1 = """  const handleMoveAboutSection = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1
    if (targetIdx < 0 || targetIdx >= aboutSections.length) return
    const updated = [...aboutSections]
    const temp = updated[index]
    const target = updated[targetIdx]
    if (temp && target) {
      updated[index] = target
      updated[targetIdx] = temp
      updated.forEach((s, idx) => { s.order = idx + 1 })
      setAboutSections(updated)
      saveToLocalStorage()
    }
  }"""

if target1 in s:
    s = s.replace(target1, fix1)
    print("1. Fixed handleMoveAboutSection")
else:
    print("1. target1 not found")

# 2. Fix Building2 in navItems
target2 = "{ id: 'facilities', label: '22. Facilities & Hierarchy', urLabel: '۲۲. سہولیات و بلڈنگز', icon: Building2, sectionsCount: campusBlocksList.length },"
fix2 = "{ id: 'facilities', label: '22. Facilities & Hierarchy', urLabel: '۲۲. سہولیات و بلڈنگز', icon: Building, sectionsCount: campusBlocksList.length },"
if target2 in s:
    s = s.replace(target2, fix2)
    print("2. Fixed Building2 in navItems")
else:
    print("2. target2 not found")

# 3. Fix setAboutHeroImage(newUrl)
target3 = """            <StudioImageEditor
              value={aboutHeroImage}
              onChange={(newUrl) => {
                setAboutHeroImage(newUrl)
                saveToLocalStorage()
              }}"""

fix3 = """            <StudioImageEditor
              value={aboutHeroImage}
              onChange={(newUrl) => {
                setAboutHeroImage(newUrl || '')
                saveToLocalStorage()
              }}"""

if target3 in s:
    s = s.replace(target3, fix3)
    print("3. Fixed setAboutHeroImage")
else:
    print("3. target3 not found")

with open('src/components/admin/WebsiteContentStudio.tsx', 'w', encoding='utf-8') as f:
    f.write(s)

