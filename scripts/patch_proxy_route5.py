import re
import os
import shutil

proxy_path = r"D:\raazi\raazi-platform\public\api\proxy.php"
out_proxy_path = r"D:\raazi\raazi-platform\out\api\proxy.php"

with open(proxy_path, "r", encoding="utf-8") as f:
    content = f.read()

# ── ROUTE 5 UPDATE ──
# Ensure ROUTE 5 loads snapshot first, skips Neon DB if snapshot exists, applies disk overrides unconditionally, and self-heals snapshot
old_route5_pattern = r"(// ROUTE 5: Admin Doctor Schedule Roster \(GET /api/admin/schedule/doctors\)\r?\n// ─+\r?\nif \(\$routeNoQuery === 'admin/schedule/doctors'\) \{)(.*?)(\n\}\r?\n\r?\n// ─+\r?\n// ROUTE 6: Batch Save)"

route5_replacement = r"""// ROUTE 5: Admin Doctor Schedule Roster (GET /api/admin/schedule/doctors)
// ─────────────────────────────────────────────────────────────────────────────
if ($routeNoQuery === 'admin/schedule/doctors') {
    $staff = verifyStaffAuth();
    if (!$staff) {
        http_response_code(401);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['error' => 'Unauthorized. Please log in with staff credentials.']);
        exit;
    }

    // 1. Load Authoritative Schedule Snapshot (Single Supreme Source of Truth)
    $data = [
        'success' => true,
        'total' => 0,
        'doctors' => [],
        'departments' => [],
        'specialties' => [],
    ];

    $snapshotData = getAuthoritativeScheduleSnapshot($snapshotFile, $snapshotVaultFile);
    if (!empty($snapshotData['doctors']) && is_array($snapshotData['doctors']) && count($snapshotData['doctors']) > 0) {
        $data = $snapshotData;
    } elseif (file_exists($adminBaselineFile)) {
        $raw = file_get_contents($adminBaselineFile);
        $data = json_decode($raw, true) ?: $data;
    }

    // Critical Fallback: If admin baseline file is missing or has 0 doctors, fall back to doctors_baseline.json
    if (empty($data['doctors']) && file_exists($publicBaselineFile)) {
        $rawPub = file_get_contents($publicBaselineFile);
        $pubDocs = json_decode($rawPub, true) ?: [];
        if (!empty($pubDocs) && is_array($pubDocs)) {
            $fallbackDoctors = [];
            $deptMap = [];
            $specMap = [];
            $dIdx = 1;
            $sIdx = 1;
            foreach ($pubDocs as $pd) {
                $pId = (int)($pd['numericId'] ?? 0) ?: count($fallbackDoctors) + 1;
                $dName = $pd['department'] ?? 'General';
                $dSlug = $pd['departmentSlug'] ?? 'general';
                if (!isset($deptMap[$dName])) {
                    $deptMap[$dName] = ['id' => $dIdx++, 'name' => $dName, 'slug' => $dSlug];
                }
                $sName = $pd['specialty'] ?? 'General';
                if (!isset($specMap[$sName])) {
                    $specMap[$sName] = ['id' => $sIdx++, 'name' => $sName, 'slug' => strtolower(preg_replace('/[^a-z0-9]+/i', '-', $sName))];
                }
                $fallbackDoctors[] = [
                    'id' => $pId,
                    'docIdString' => $pd['id'] ?? ('doc-' . ($pd['slug'] ?? $pId)),
                    'name' => $pd['name'] ?? '',
                    'nameUrdu' => $pd['nameUr'] ?? '',
                    'title' => 'Dr.',
                    'slug' => $pd['slug'] ?? '',
                    'gender' => $pd['gender'] ?? 'male',
                    'imageUrl' => $pd['imageUrl'] ?? null,
                    'cardImageUrl' => $pd['cardImageUrl'] ?? null,
                    'statusTags' => $pd['statusTags'] ?? [],
                    'designation' => $pd['designation'] ?? 'Consultant',
                    'pmdc' => $pd['pmdc'] ?? '',
                    'isActive' => isset($pd['isActive']) ? (bool)$pd['isActive'] : true,
                    'department' => $deptMap[$dName],
                    'specialty' => $specMap[$sName],
                    'opdSchedule' => $pd['opdSchedule'] ?? [],
                    'appointmentNote' => $pd['displayLocationCode'] ?? '',
                ];
            }
            $data['doctors'] = $fallbackDoctors;
            $data['departments'] = array_values($deptMap);
            $data['specialties'] = array_values($specMap);
            $data['total'] = count($fallbackDoctors);
        }
    }

    // Disk snapshot is the single supreme source of truth.
    // Query Neon PostgreSQL ONLY if disk has zero doctors.
    $pdo = empty($data['doctors']) ? getNeonPdo() : null;
    $dbDoctorOverrides = [];
    if ($pdo) {
        try {
            $docStmt = $pdo->query("
                SELECT 
                    d.id, 
                    d.slug, 
                    d.designation, 
                    d.designation_urdu, 
                    d.pmdc, 
                    d.clinic_location_location_note, 
                    d.is_active, 
                    d._status,
                    d.status_tags, 
                    d.image_url, 
                    d.card_image_url, 
                    d.updated_at,
                    COALESCE(dl_en.name, '') AS name,
                    COALESCE(dl_ur.name, '') AS name_urdu,
                    COALESCE(dl_en.appointment_note, d.clinic_location_location_note, '') AS appointment_note
                FROM doctors d
                LEFT JOIN doctors_locales dl_en ON dl_en._parent_id = d.id AND dl_en._locale = 'en'
                LEFT JOIN doctors_locales dl_ur ON dl_ur._parent_id = d.id AND dl_ur._locale = 'ur'
                ORDER BY d.id;
            ");
            if ($docStmt) {
                $dbDocs = $docStmt->fetchAll(PDO::FETCH_ASSOC);
                foreach ($dbDocs as $dd) {
                    $dId = (string)$dd['id'];
                    $sTags = [];
                    if (!empty($dd['status_tags'])) {
                        $parsedTags = json_decode($dd['status_tags'], true);
                        if (is_array($parsedTags) && isset($parsedTags['tags'])) {
                            $sTags = $parsedTags['tags'];
                        } elseif (is_array($parsedTags)) {
                            $sTags = $parsedTags;
                        }
                    }
                    $dbDoctorOverrides[$dId] = [
                        'id' => (int)$dd['id'],
                        'slug' => $dd['slug'],
                        'name' => !empty($dd['name']) ? $dd['name'] : null,
                        'nameUrdu' => !empty($dd['name_urdu']) ? $dd['name_urdu'] : null,
                        'designation' => $dd['designation'],
                        'pmdc' => $dd['pmdc'],
                        'appointmentNote' => $dd['appointment_note'],
                        'isActive' => $dd['is_active'] !== null ? (bool)$dd['is_active'] : true,
                        'statusTags' => $sTags,
                        'imageUrl' => $dd['image_url'],
                        'cardImageUrl' => $dd['card_image_url'],
                        'updatedAt' => $dd['updated_at'],
                        'opdSchedule' => [],
                    ];
                    if (!empty($dd['slug'])) {
                        $dbDoctorOverrides[strtolower(trim($dd['slug']))] = &$dbDoctorOverrides[$dId];
                        $cleanSlug = preg_replace('/^dr-/', '', strtolower(trim($dd['slug'])));
                        $dbDoctorOverrides[$cleanSlug] = &$dbDoctorOverrides[$dId];
                    }
                }
            }

            $schedStmt = $pdo->query('
                SELECT s._parent_id, s.id, s._order, s.start_time, s.end_time, s.schedule_note, s.schedule_verified,
                       COALESCE(array_agg(sd.value ORDER BY sd."order") FILTER (WHERE sd.value IS NOT NULL), \'{}\') as days
                FROM doctors_opd_schedule s
                LEFT JOIN doctors_opd_schedule_days sd ON sd.parent_id = s.id
                GROUP BY s.id, s._parent_id, s._order, s.start_time, s.end_time, s.schedule_note, s.schedule_verified
                ORDER BY s._parent_id, s._order;
            ');
            if ($schedStmt) {
                $schedRows = $schedStmt->fetchAll(PDO::FETCH_ASSOC);
                foreach ($schedRows as $sr) {
                    $pId = (string)$sr['_parent_id'];
                    if (isset($dbDoctorOverrides[$pId])) {
                        $rawDays = $sr['days'] ?? '';
                        $cleanDays = [];
                        if (is_array($rawDays)) {
                            $cleanDays = $rawDays;
                        } elseif (is_string($rawDays)) {
                            $trimmed = trim($rawDays, '{}');
                            if ($trimmed !== '') {
                                $cleanDays = array_map(function($d) { return trim($d, '"\' '); }, explode(',', $trimmed));
                            }
                        }
                        $cleanDays = array_values(array_filter($cleanDays));
                        $dbDoctorOverrides[$pId]['opdSchedule'][] = [
                            'id' => $sr['id'],
                            'days' => $cleanDays,
                            'startTime' => $sr['start_time'] ?? '',
                            'endTime' => $sr['end_time'] ?? '',
                            'scheduleNote' => $sr['schedule_note'] ?? '',
                            'scheduleVerified' => (bool)$sr['schedule_verified'],
                        ];
                    }
                }
            }
        } catch (\Throwable $e) {}
    }

    // Overlay saved overrides with permanent vault backup resilience
    $diskOverrides = getMergedDoctorOverrides($overridesFile, $vaultFile);

    $ovrById = [];
    $ovrBySlug = [];
    foreach ($diskOverrides as $k => $ovr) {
        if (!empty($ovr['id'])) $ovrById[(string)$ovr['id']] = $ovr;
        if (!empty($ovr['slug'])) $ovrBySlug[strtolower($ovr['slug'])] = $ovr;
    }

    $finalDoctors = [];
    foreach ($data['doctors'] as $doc) {
        $idStr = (string)($doc['id'] ?? '');
        $slugStr = strtolower($doc['slug'] ?? '');
        $dbMatch = $dbDoctorOverrides[$idStr] ?? $dbDoctorOverrides[$slugStr] ?? null;
        $diskMatch = $ovrById[$idStr] ?? $ovrBySlug[$slugStr] ?? null;

        // Permanently deleted check - never re-show deleted consultants
        if ($diskMatch && !empty($diskMatch['isDeleted'])) {
            continue;
        }

        // 1. Apply baseline DB match only if disk snapshot was initially empty
        if ($dbMatch && empty($snapshotData['doctors'])) {
            if (!empty($dbMatch['opdSchedule'])) $doc['opdSchedule'] = $dbMatch['opdSchedule'];
            if (!empty($dbMatch['statusTags'])) $doc['statusTags'] = $dbMatch['statusTags'];
            if (isset($dbMatch['isActive'])) $doc['isActive'] = (bool)$dbMatch['isActive'];
            if (isset($dbMatch['imageUrl']) && $dbMatch['imageUrl'] !== null) $doc['imageUrl'] = $dbMatch['imageUrl'];
            if (isset($dbMatch['cardImageUrl']) && $dbMatch['cardImageUrl'] !== null) $doc['cardImageUrl'] = $dbMatch['cardImageUrl'];
            if (isset($dbMatch['name']) && $dbMatch['name'] !== null) $doc['name'] = $dbMatch['name'];
            if (isset($dbMatch['nameUrdu']) && $dbMatch['nameUrdu'] !== null) $doc['nameUrdu'] = $dbMatch['nameUrdu'];
            if (isset($dbMatch['designation']) && $dbMatch['designation'] !== null) $doc['designation'] = $dbMatch['designation'];
            if (isset($dbMatch['pmdc']) && $dbMatch['pmdc'] !== null) $doc['pmdc'] = $dbMatch['pmdc'];
            if (isset($dbMatch['updatedAt']) && $dbMatch['updatedAt'] !== null) $doc['updatedAt'] = $dbMatch['updatedAt'];
        }

        // 2. Disk overrides ALWAYS win unconditionally
        if ($diskMatch) {
            if (isset($diskMatch['opdSchedule'])) $doc['opdSchedule'] = $diskMatch['opdSchedule'];
            if (isset($diskMatch['statusTags'])) $doc['statusTags'] = $diskMatch['statusTags'];
            if (isset($diskMatch['isActive'])) $doc['isActive'] = (bool)$diskMatch['isActive'];
            if (isset($diskMatch['imageUrl'])) $doc['imageUrl'] = $diskMatch['imageUrl'];
            if (isset($diskMatch['cardImageUrl'])) $doc['cardImageUrl'] = $diskMatch['cardImageUrl'];
            if (isset($diskMatch['name'])) $doc['name'] = $diskMatch['name'];
            if (isset($diskMatch['nameUrdu'])) $doc['nameUrdu'] = $diskMatch['nameUrdu'];
            if (isset($diskMatch['designation'])) $doc['designation'] = $diskMatch['designation'];
            if (isset($diskMatch['pmdc'])) $doc['pmdc'] = $diskMatch['pmdc'];
            if (isset($diskMatch['updatedAt'])) $doc['updatedAt'] = $diskMatch['updatedAt'];
        }

        $finalDoctors[] = $doc;
    }

    // Append newly created doctors from $diskOverrides that are not in admin baseline
    $existingAdminIds = [];
    $existingAdminSlugs = [];
    foreach ($finalDoctors as $fd) {
        $existingAdminIds[(string)($fd['id'] ?? '')] = true;
        if (!empty($fd['slug'])) $existingAdminSlugs[strtolower($fd['slug'])] = true;
    }
    foreach ($diskOverrides as $ovrVal) {
        if (!is_array($ovrVal) || empty($ovrVal['name']) || !empty($ovrVal['isDeleted'])) continue;
        $ovrId = (string)($ovrVal['id'] ?? '');
        $ovrSlug = strtolower($ovrVal['slug'] ?? '');
        if (!empty($ovrId) && isset($existingAdminIds[$ovrId])) continue;
        if (!empty($ovrSlug) && isset($existingAdminSlugs[$ovrSlug])) continue;
        $finalDoctors[] = $ovrVal;
        if (!empty($ovrId)) $existingAdminIds[$ovrId] = true;
        if (!empty($ovrSlug)) $existingAdminSlugs[$ovrSlug] = true;
    }

    foreach ($finalDoctors as &$fdDoc) {
        sanitizeDoctorScheduleNotes($fdDoc);
    }
    unset($fdDoc);

    $data['doctors'] = $finalDoctors;
    $data['total'] = count($finalDoctors);

    // Self-healing: permanently preserve final roster into authoritative snapshot and admin baseline
    if (count($finalDoctors) > 0) {
        $encodedSnapshot = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        @file_put_contents($snapshotFile, $encodedSnapshot, LOCK_EX);
        @file_put_contents($snapshotVaultFile, $encodedSnapshot, LOCK_EX);
        @file_put_contents($adminBaselineFile, $encodedSnapshot, LOCK_EX);
    }

    $data['user'] = $staff;

    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-cache, no-store, must-revalidate, max-age=0');
    header('Pragma: no-cache');
    header('Expires: 0');
    echo json_encode($data);
    exit;
}

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE 6: Batch Save"""

match = re.search(old_route5_pattern, content, re.DOTALL)
if match:
    content = content[:match.start()] + route5_replacement + content[match.end()-len("\n// ─────────────────────────────────────────────────────────────────────────────\n// ROUTE 6: Batch Save"):]
    print("✓ Successfully replaced ROUTE 5")
else:
    print("FAILED to find ROUTE 5 pattern!")

with open(proxy_path, "w", encoding="utf-8") as f:
    f.write(content)
print(f"Updated {proxy_path}")
