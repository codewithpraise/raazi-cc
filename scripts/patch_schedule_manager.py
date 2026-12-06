import re

manager_path = r"D:\raazi\raazi-platform\src\components\admin\DoctorScheduleManager.tsx"

with open(manager_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Patch fetchData fallback to check localStorage snapshot
old_fetch_fallback = """      // Resilient Fallback: If API returned empty doctors or failed, use DOCTORS_DATA so 0 doctors never occurs
      if (!data || !Array.isArray(data.doctors) || data.doctors.length === 0) {"""

new_fetch_fallback = """      // Resilient Fallback: If API returned empty doctors or failed, check client snapshot before DOCTORS_DATA
      if (!data || !Array.isArray(data.doctors) || data.doctors.length === 0) {
        if (typeof window !== 'undefined') {
          try {
            const rawSnap = localStorage.getItem('raazi_schedule_manager_snapshot_v1')
            if (rawSnap) {
              const parsedDocs = JSON.parse(rawSnap)
              if (Array.isArray(parsedDocs) && parsedDocs.length > 0) {
                const snapDepts: Array<{ id: number; name: string; slug: string }> = []
                const snapSpecs: Array<{ id: number; name: string; slug: string }> = []
                const dSeen = new Map<string, number>()
                const sSeen = new Map<string, number>()
                let dC = 1
                let sC = 1
                for (const d of parsedDocs) {
                  const dN = d.department?.name || 'General'
                  const dS = d.department?.slug || 'general'
                  if (!dSeen.has(dN)) {
                    dSeen.set(dN, dC)
                    snapDepts.push({ id: dC++, name: dN, slug: dS })
                  }
                  const sN = d.specialty?.name || 'General'
                  const sS = d.specialty?.slug || 'general'
                  if (!sSeen.has(sN)) {
                    sSeen.set(sN, sC)
                    snapSpecs.push({ id: sC++, name: sN, slug: sS })
                  }
                }
                data = {
                  success: true,
                  total: parsedDocs.length,
                  doctors: parsedDocs,
                  departments: snapDepts,
                  specialties: snapSpecs,
                }
              }
            }
          } catch {}
        }
      }

      if (!data || !Array.isArray(data.doctors) || data.doctors.length === 0) {"""

if old_fetch_fallback in content:
    content = content.replace(old_fetch_fallback, new_fetch_fallback)
    print("✓ Patched fetchData in DoctorScheduleManager.tsx")
else:
    print("FAILED to find old_fetch_fallback!")

# 2. Patch handleSaveSelectedDoctors to persist into vault and snapshot
old_save_sel = """      if (Array.isArray(data.updatedDoctors) && data.updatedDoctors.length > 0) {
        const updateMap = new Map<number, string>(data.updatedDoctors.map((u: any) => [u.id, u.updatedAt]))
        setDoctors(prev =>
          prev.map(d => updateMap.has(d.id) ? { ...d, updatedAt: updateMap.get(d.id)! } : d)
        )
        setOriginalDoctors(prev =>
          prev.map(d => {
            const currentDoc = doctors.find(curr => curr.id === d.id) || d
            return updateMap.has(d.id)
              ? { ...JSON.parse(JSON.stringify(currentDoc)), updatedAt: updateMap.get(d.id)! }
              : d
          })
        )
      }
      clearSelection()"""

new_save_sel = """      if (Array.isArray(data.updatedDoctors) && data.updatedDoctors.length > 0) {
        const updateMap = new Map<number, string>(data.updatedDoctors.map((u: any) => [u.id, u.updatedAt]))
        setDoctors(prev =>
          prev.map(d => updateMap.has(d.id) ? { ...d, updatedAt: updateMap.get(d.id)! } : d)
        )
        setOriginalDoctors(prev =>
          prev.map(d => {
            const currentDoc = doctors.find(curr => curr.id === d.id) || d
            return updateMap.has(d.id)
              ? { ...JSON.parse(JSON.stringify(currentDoc)), updatedAt: updateMap.get(d.id)! }
              : d
          })
        )
      }

      // Persist selected saved doctors into client safety vault & localStorage snapshot
      const v = loadScheduleVault()
      for (const item of payloadDoctors) {
        v.overrides[item.id] = {
          opdSchedule: item.opdSchedule,
          statusTags: item.statusTags,
          isActive: item.isActive,
          name: item.name,
          nameUrdu: item.nameUrdu,
          imageUrl: item.imageUrl,
          cardImageUrl: item.cardImageUrl,
          updatedAt: new Date().toISOString(),
        }
      }
      v.lastSavedAt = new Date().toISOString()
      saveScheduleVault(v)

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('raazi_schedule_manager_snapshot_v1', JSON.stringify(doctors))
        } catch {}
      }

      clearSelection()"""

if old_save_sel in content:
    content = content.replace(old_save_sel, new_save_sel)
    print("✓ Patched handleSaveSelectedDoctors in DoctorScheduleManager.tsx")
else:
    print("FAILED to find old_save_sel!")

# 3. Patch handleSaveAll to persist snapshot
old_save_all = """      v.lastSavedAt = new Date().toISOString()
      saveScheduleVault(v)
    } catch (err: any) {
      setSaveErrorMsg(`${err.message || 'Error saving changes'}`)
    } finally {
      setSaving(false)
    }
  }
  handleSaveAllRef.current = handleSaveAll"""

new_save_all = """      v.lastSavedAt = new Date().toISOString()
      saveScheduleVault(v)

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('raazi_schedule_manager_snapshot_v1', JSON.stringify(doctors))
        } catch {}
      }
    } catch (err: any) {
      setSaveErrorMsg(`${err.message || 'Error saving changes'}`)
    } finally {
      setSaving(false)
    }
  }
  handleSaveAllRef.current = handleSaveAll"""

if old_save_all in content:
    content = content.replace(old_save_all, new_save_all)
    print("✓ Patched handleSaveAll in DoctorScheduleManager.tsx")
else:
    print("FAILED to find old_save_all!")

# 4. Patch handleSaveSingleDoctor to persist snapshot
old_save_single = """      v.lastSavedAt = new Date().toISOString()
      saveScheduleVault(v)
    } catch (err: any) {
      setSaveErrorMsg(`${err.message || 'Error saving changes'}`)
    } finally {
      setSaving(false)
    }
  }

  return ("""

new_save_single = """      v.lastSavedAt = new Date().toISOString()
      saveScheduleVault(v)

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('raazi_schedule_manager_snapshot_v1', JSON.stringify(doctors))
        } catch {}
      }
    } catch (err: any) {
      setSaveErrorMsg(`${err.message || 'Error saving changes'}`)
    } finally {
      setSaving(false)
    }
  }

  return ("""

if old_save_single in content:
    content = content.replace(old_save_single, new_save_single)
    print("✓ Patched handleSaveSingleDoctor in DoctorScheduleManager.tsx")
else:
    print("FAILED to find old_save_single!")

# 5. Patch handleDeleteDoctor
old_del = """      setDeleteConfirmDoctor(null)
      setSaveSuccessMsg(data.message || 'Consultant removed from active roster.')"""

new_del = """      if (typeof window !== 'undefined') {
        try {
          const nextDocs = mode === 'delete' ? doctors.filter(d => d.id !== doctorId) : doctors.map(d => d.id === doctorId ? { ...d, isActive: false } : d)
          localStorage.setItem('raazi_schedule_manager_snapshot_v1', JSON.stringify(nextDocs))
        } catch {}
      }
      setDeleteConfirmDoctor(null)
      setSaveSuccessMsg(data.message || 'Consultant removed from active roster.')"""

if old_del in content:
    content = content.replace(old_del, new_del)
    print("✓ Patched handleDeleteDoctor in DoctorScheduleManager.tsx")
else:
    print("FAILED to find old_del!")

# 6. Patch onCreated modal callback
old_create = """            v.deletedIds = (v.deletedIds || []).filter(id => id !== newDoc.id)
            saveScheduleVault(v)
            setSaveSuccessMsg(`Consultant "${newDoc.name}" added successfully to hospital roster!`)"""

new_create = """            v.deletedIds = (v.deletedIds || []).filter(id => id !== newDoc.id)
            saveScheduleVault(v)
            if (typeof window !== 'undefined') {
              try {
                localStorage.setItem('raazi_schedule_manager_snapshot_v1', JSON.stringify([newDoc, ...doctors]))
              } catch {}
            }
            setSaveSuccessMsg(`Consultant "${newDoc.name}" added successfully to hospital roster!`)"""

if old_create in content:
    content = content.replace(old_create, new_create)
    print("✓ Patched onCreated in DoctorScheduleManager.tsx")
else:
    print("FAILED to find old_create!")

with open(manager_path, "w", encoding="utf-8") as f:
    f.write(content)

print(f"Updated {manager_path}")
