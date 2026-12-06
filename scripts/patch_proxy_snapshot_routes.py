import re
import os
import shutil

proxy_path = r"D:\raazi\raazi-platform\public\api\proxy.php"
out_proxy_path = r"D:\raazi\raazi-platform\out\api\proxy.php"

with open(proxy_path, "r", encoding="utf-8") as f:
    content = f.read()

# ── 1. ROUTE 6: BATCH SAVE ──
old_r6_admin = r"""    // Also persist updates into baseline datasets so public views immediately reflect changes
    if (file_exists($adminBaselineFile)) {
        $rawAdmin = file_get_contents($adminBaselineFile);
        $adminData = json_decode($rawAdmin, true);
        if (!empty($adminData['doctors']) && is_array($adminData['doctors'])) {
            foreach ($adminData['doctors'] as &$ad) {
                $adId = (string)($ad['id'] ?? '');
                $adSlug = strtolower($ad['slug'] ?? '');
                $match = $overrides[$adId] ?? $overrides[$adSlug] ?? null;
                if ($match) {
                    if (isset($match['opdSchedule'])) $ad['opdSchedule'] = $match['opdSchedule'];
                    if (isset($match['statusTags'])) $ad['statusTags'] = $match['statusTags'];
                    if (isset($match['isActive'])) $ad['isActive'] = (bool)$match['isActive'];
                    if (isset($match['imageUrl'])) $ad['imageUrl'] = $match['imageUrl'];
                    if (isset($match['cardImageUrl'])) $ad['cardImageUrl'] = $match['cardImageUrl'];
                }
            }
            unset($ad);
            file_put_contents($adminBaselineFile, json_encode($adminData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
        }
    }"""

new_r6_admin = r"""    // Persist updates into Authoritative Schedule Snapshot, Vault Snapshot, and Admin Baseline
    // Single Supreme Source of Truth: When changes are saved, this snapshot locks in the exact timings
    $snapData = getAuthoritativeScheduleSnapshot($snapshotFile, $snapshotVaultFile);
    if (empty($snapData['doctors']) && file_exists($adminBaselineFile)) {
        $rawAdmin = file_get_contents($adminBaselineFile);
        $snapData = json_decode($rawAdmin, true) ?: ['doctors' => []];
    }
    if (!empty($snapData['doctors']) && is_array($snapData['doctors'])) {
        foreach ($snapData['doctors'] as &$ad) {
            $adId = (string)($ad['id'] ?? '');
            $adSlug = strtolower($ad['slug'] ?? '');
            $match = $overrides[$adId] ?? $overrides[$adSlug] ?? null;
            if ($match) {
                if (isset($match['opdSchedule'])) $ad['opdSchedule'] = $match['opdSchedule'];
                if (isset($match['statusTags'])) $ad['statusTags'] = $match['statusTags'];
                if (isset($match['isActive'])) $ad['isActive'] = (bool)$match['isActive'];
                if (isset($match['imageUrl'])) $ad['imageUrl'] = $match['imageUrl'];
                if (isset($match['cardImageUrl'])) $ad['cardImageUrl'] = $match['cardImageUrl'];
                if (isset($match['name'])) $ad['name'] = $match['name'];
                if (isset($match['nameUrdu'])) $ad['nameUrdu'] = $match['nameUrdu'];
                if (isset($match['designation'])) $ad['designation'] = $match['designation'];
                if (isset($match['pmdc'])) $ad['pmdc'] = $match['pmdc'];
                if (isset($match['appointmentNote'])) $ad['appointmentNote'] = $match['appointmentNote'];
                if (isset($match['updatedAt'])) $ad['updatedAt'] = $match['updatedAt'];
            }
        }
        unset($ad);
        $encSnap = json_encode($snapData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        file_put_contents($snapshotFile, $encSnap, LOCK_EX);
        file_put_contents($snapshotVaultFile, $encSnap, LOCK_EX);
        file_put_contents($adminBaselineFile, $encSnap, LOCK_EX);
    }"""

if old_r6_admin in content:
    content = content.replace(old_r6_admin, new_r6_admin)
    print("✓ Replaced ROUTE 6 admin persistence")
else:
    print("FAILED to find old_r6_admin!")

# Also ensure publicVaultFile is updated in ROUTE 6
old_r6_pub = r"""            file_put_contents($publicBaselineFile, json_encode($pubList, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
        }
    }"""

new_r6_pub = r"""            $encPub = json_encode($pubList, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
            file_put_contents($publicBaselineFile, $encPub, LOCK_EX);
            file_put_contents($publicVaultFile, $encPub, LOCK_EX);
        }
    }"""

if old_r6_pub in content:
    content = content.replace(old_r6_pub, new_r6_pub)
    print("✓ Replaced ROUTE 6 public persistence")
else:
    print("FAILED to find old_r6_pub!")

# ── 2. ROUTE 7.5: CREATE DOCTOR ──
old_r75 = r"""    // 3. Update admin baseline
    if (file_exists($adminBaselineFile)) {
        $baseData = json_decode(file_get_contents($adminBaselineFile), true) ?: [];
        $baseData['doctors'] = $baseData['doctors'] ?? [];
        $baseData['doctors'][] = $newDocRecord;
        $baseData['total'] = count($baseData['doctors']);
        file_put_contents($adminBaselineFile, json_encode($baseData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
    }

    // 4. Update public baseline"""

new_r75 = r"""    // 3. Update Authoritative Schedule Snapshot, Vault, and Admin Baseline
    $snapData = getAuthoritativeScheduleSnapshot($snapshotFile, $snapshotVaultFile);
    if (empty($snapData['doctors']) && file_exists($adminBaselineFile)) {
        $snapData = json_decode(file_get_contents($adminBaselineFile), true) ?: [];
    }
    $snapData['doctors'] = $snapData['doctors'] ?? [];
    $snapData['doctors'][] = $newDocRecord;
    $snapData['total'] = count($snapData['doctors']);
    $encSnap = json_encode($snapData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    file_put_contents($snapshotFile, $encSnap, LOCK_EX);
    file_put_contents($snapshotVaultFile, $encSnap, LOCK_EX);
    file_put_contents($adminBaselineFile, $encSnap, LOCK_EX);

    // 4. Update public baseline"""

if old_r75 in content:
    content = content.replace(old_r75, new_r75)
    print("✓ Replaced ROUTE 7.5 admin persistence")
else:
    print("FAILED to find old_r75!")

old_r75_pub = r"""        file_put_contents($publicBaselineFile, json_encode($pubData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
    }

    // 5. Update overrides and permanent vault"""

new_r75_pub = r"""        $encPub = json_encode($pubData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        file_put_contents($publicBaselineFile, $encPub, LOCK_EX);
        file_put_contents($publicVaultFile, $encPub, LOCK_EX);
    }

    // 5. Update overrides and permanent vault"""

if old_r75_pub in content:
    content = content.replace(old_r75_pub, new_r75_pub)
    print("✓ Replaced ROUTE 7.5 public persistence")
else:
    print("FAILED to find old_r75_pub!")

# ── 3. ROUTE 8: DELETE DOCTOR ──
old_r8_del = r"""            // 2. Remove from admin baseline
            if (file_exists($adminBaselineFile)) {
                $baseData = json_decode(file_get_contents($adminBaselineFile), true) ?: [];
                if (!empty($baseData['doctors'])) {
                    $baseData['doctors'] = array_values(array_filter($baseData['doctors'], function($d) use ($idStr, $slug) {
                        $matchId = (string)($d['id'] ?? '') === $idStr;
                        $matchSlug = !empty($slug) && strtolower($d['slug'] ?? '') === strtolower($slug);
                        return !$matchId && !$matchSlug;
                    }));
                    $baseData['total'] = count($baseData['doctors']);
                    file_put_contents($adminBaselineFile, json_encode($baseData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
                }
            }

            // 3. Remove from public baseline
            if (file_exists($publicBaselineFile)) {
                $pubData = json_decode(file_get_contents($publicBaselineFile), true) ?: [];
                if (!empty($pubData)) {
                    $pubData = array_values(array_filter($pubData, function($pd) use ($idStr, $slug) {
                        $matchNum = (string)($pd['numericId'] ?? '') === $idStr;
                        $matchId = (string)($pd['id'] ?? '') === $idStr;
                        $matchSlug = !empty($slug) && strtolower($pd['slug'] ?? '') === strtolower($slug);
                        return !$matchNum && !$matchId && !$matchSlug;
                    }));
                    file_put_contents($publicBaselineFile, json_encode($pubData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
                }
            }"""

new_r8_del = r"""            // 2. Remove from Authoritative Schedule Snapshot, Vault, and Admin Baseline
            $snapData = getAuthoritativeScheduleSnapshot($snapshotFile, $snapshotVaultFile);
            if (empty($snapData['doctors']) && file_exists($adminBaselineFile)) {
                $snapData = json_decode(file_get_contents($adminBaselineFile), true) ?: [];
            }
            if (!empty($snapData['doctors'])) {
                $snapData['doctors'] = array_values(array_filter($snapData['doctors'], function($d) use ($idStr, $slug) {
                    $matchId = (string)($d['id'] ?? '') === $idStr;
                    $matchSlug = !empty($slug) && strtolower($d['slug'] ?? '') === strtolower($slug);
                    return !$matchId && !$matchSlug;
                }));
                $snapData['total'] = count($snapData['doctors']);
                $encSnap = json_encode($snapData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
                file_put_contents($snapshotFile, $encSnap, LOCK_EX);
                file_put_contents($snapshotVaultFile, $encSnap, LOCK_EX);
                file_put_contents($adminBaselineFile, $encSnap, LOCK_EX);
            }

            // 3. Remove from public baseline and public vault
            if (file_exists($publicBaselineFile)) {
                $pubData = json_decode(file_get_contents($publicBaselineFile), true) ?: [];
                if (!empty($pubData)) {
                    $pubData = array_values(array_filter($pubData, function($pd) use ($idStr, $slug) {
                        $matchNum = (string)($pd['numericId'] ?? '') === $idStr;
                        $matchId = (string)($pd['id'] ?? '') === $idStr;
                        $matchSlug = !empty($slug) && strtolower($pd['slug'] ?? '') === strtolower($slug);
                        return !$matchNum && !$matchId && !$matchSlug;
                    }));
                    $encPub = json_encode($pubData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
                    file_put_contents($publicBaselineFile, $encPub, LOCK_EX);
                    file_put_contents($publicVaultFile, $encPub, LOCK_EX);
                }
            }"""

if old_r8_del in content:
    content = content.replace(old_r8_del, new_r8_del)
    print("✓ Replaced ROUTE 8 delete persistence")
else:
    print("FAILED to find old_r8_del!")

# Deactivate mode in ROUTE 8:
old_r8_deact = r"""        // Also update baseline JSON files
        if (file_exists($adminBaselineFile)) {
            $baseData = json_decode(file_get_contents($adminBaselineFile), true) ?: [];
            if (!empty($baseData['doctors'])) {
                foreach ($baseData['doctors'] as &$d) {
                    if ((string)($d['id'] ?? '') === $idStr || (!empty($slug) && strtolower($d['slug'] ?? '') === strtolower($slug))) {
                        $d['isActive'] = false;
                        $d['updatedAt'] = date('c');
                    }
                }
                unset($d);
                file_put_contents($adminBaselineFile, json_encode($baseData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
            }
        }
        if (file_exists($publicBaselineFile)) {
            $pubData = json_decode(file_get_contents($publicBaselineFile), true) ?: [];
            if (!empty($pubData)) {
                foreach ($pubData as &$pd) {
                    if ((string)($pd['numericId'] ?? '') === $idStr || (string)($pd['id'] ?? '') === $idStr || (!empty($slug) && strtolower($pd['slug'] ?? '') === strtolower($slug))) {
                        $pd['isActive'] = false;
                        $pd['updatedAt'] = date('c');
                    }
                }
                unset($pd);
                file_put_contents($publicBaselineFile, json_encode($pubData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
            }
        }"""

new_r8_deact = r"""        // Also update Authoritative Schedule Snapshot, Vault, and Baseline JSON files
        $snapData = getAuthoritativeScheduleSnapshot($snapshotFile, $snapshotVaultFile);
        if (empty($snapData['doctors']) && file_exists($adminBaselineFile)) {
            $snapData = json_decode(file_get_contents($adminBaselineFile), true) ?: [];
        }
        if (!empty($snapData['doctors'])) {
            foreach ($snapData['doctors'] as &$d) {
                if ((string)($d['id'] ?? '') === $idStr || (!empty($slug) && strtolower($d['slug'] ?? '') === strtolower($slug))) {
                    $d['isActive'] = false;
                    $d['updatedAt'] = date('c');
                }
            }
            unset($d);
            $encSnap = json_encode($snapData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
            file_put_contents($snapshotFile, $encSnap, LOCK_EX);
            file_put_contents($snapshotVaultFile, $encSnap, LOCK_EX);
            file_put_contents($adminBaselineFile, $encSnap, LOCK_EX);
        }
        if (file_exists($publicBaselineFile)) {
            $pubData = json_decode(file_get_contents($publicBaselineFile), true) ?: [];
            if (!empty($pubData)) {
                foreach ($pubData as &$pd) {
                    if ((string)($pd['numericId'] ?? '') === $idStr || (string)($pd['id'] ?? '') === $idStr || (!empty($slug) && strtolower($pd['slug'] ?? '') === strtolower($slug))) {
                        $pd['isActive'] = false;
                        $pd['updatedAt'] = date('c');
                    }
                }
                unset($pd);
                $encPub = json_encode($pubData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
                file_put_contents($publicBaselineFile, $encPub, LOCK_EX);
                file_put_contents($publicVaultFile, $encPub, LOCK_EX);
            }
        }"""

if old_r8_deact in content:
    content = content.replace(old_r8_deact, new_r8_deact)
    print("✓ Replaced ROUTE 8 deactivate persistence")
else:
    print("FAILED to find old_r8_deact!")

with open(proxy_path, "w", encoding="utf-8") as f:
    f.write(content)
print(f"Updated {proxy_path}")

shutil.copyfile(proxy_path, out_proxy_path)
print(f"Copied to {out_proxy_path}")
