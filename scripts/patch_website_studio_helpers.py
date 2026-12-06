import re

with open('src/components/admin/WebsiteContentStudio.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add section helper functions after handleSaveDynamicSections
target1 = """    } finally {
      setSaving(false)
      setTimeout(() => setToastMessage(null), 5000)
    }
  }

  // Auto-save draft to localStorage whenever critical state updates"""

replacement1 = """    } finally {
      setSaving(false)
      setTimeout(() => setToastMessage(null), 5000)
    }
  }

  const handleUpdateDynamicSection = (pageType: 'careers' | 'news', id: string, patch: Partial<StudioDynamicSection>) => {
    setIsDirty(true)
    if (pageType === 'careers') {
      setCareerSections(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s))
    } else {
      setNewsSections(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s))
    }
  }

  const handleToggleSectionVisibility = (pageType: 'careers' | 'news', id: string) => {
    setIsDirty(true)
    if (pageType === 'careers') {
      setCareerSections(prev => prev.map(s => s.id === id ? { ...s, isVisible: s.isVisible === false ? true : false } : s))
    } else {
      setNewsSections(prev => prev.map(s => s.id === id ? { ...s, isVisible: s.isVisible === false ? true : false } : s))
    }
  }

  const handleDeleteDynamicSection = (pageType: 'careers' | 'news', id: string) => {
    setIsDirty(true)
    if (pageType === 'careers') {
      setCareerSections(prev => prev.filter(s => s.id !== id))
    } else {
      setNewsSections(prev => prev.filter(s => s.id !== id))
    }
  }

  const handleMoveDynamicSection = (pageType: 'careers' | 'news', index: number, direction: 'up' | 'down') => {
    setIsDirty(true)
    const updater = (prev: StudioDynamicSection[]) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= prev.length) return prev
      const next = [...prev]
      const [moved] = next.splice(index, 1)
      if (moved) next.splice(targetIndex, 0, moved)
      return next
    }
    if (pageType === 'careers') {
      setCareerSections(updater)
    } else {
      setNewsSections(updater)
    }
  }

  // Auto-save draft to localStorage whenever critical state updates"""

if target1 in content:
    content = content.replace(target1, replacement1)
    print("Successfully added dynamic section helpers.")
else:
    # try normalized whitespace
    target1_norm = target1.replace('\r\n', '\n')
    content_norm = content.replace('\r\n', '\n')
    if target1_norm in content_norm:
        content = content_norm.replace(target1_norm, replacement1.replace('\r\n', '\n'))
        print("Successfully added dynamic section helpers (normalized).")
    else:
        print("ERROR: target1 not found!")

# 2. Fix newsArticles swapping TS error
target2 = """                    const next = [...newsArticles]
                    const temp = next[idx]
                    next[idx] = next[idx - 1]
                    next[idx - 1] = temp"""

replacement2 = """                    const next = [...newsArticles]
                    const temp = next[idx]!
                    next[idx] = next[idx - 1]!
                    next[idx - 1] = temp"""

target3 = """                    const next = [...newsArticles]
                    const temp = next[idx]
                    next[idx] = next[idx + 1]
                    next[idx + 1] = temp"""

replacement3 = """                    const next = [...newsArticles]
                    const temp = next[idx]!
                    next[idx] = next[idx + 1]!
                    next[idx + 1] = temp"""

content = content.replace(target2, replacement2).replace(target3, replacement3)
content = content.replace(target2.replace('\r\n', '\n'), replacement2.replace('\r\n', '\n')).replace(target3.replace('\r\n', '\n'), replacement3.replace('\r\n', '\n'))

with open('src/components/admin/WebsiteContentStudio.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Patch applied to WebsiteContentStudio.tsx")

