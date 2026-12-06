import os
import re
import glob

print("--- Starting comprehensive patch of out/ and public/ ---")

# 1. First, clean all JSON files
json_files = [
    'raazi-platform/public/api/data/doctors_baseline.json',
    'raazi-platform/public/api/data/admin_doctors_baseline.json',
    'raazi-platform/out/api/data/doctors_baseline.json',
    'raazi-platform/out/api/data/admin_doctors_baseline.json',
]

def clean_note_text(text):
    if not text:
        return ""
    lower = text.lower()
    if any(k in lower for k in ['verified', 'sheet', 'legacy', 'approved', 'staging']):
        return ""
    return text

# 2. Walk all HTML, JS, JSON files in out/
modified_count = 0
clean_display_code = """(function(str, days){
    if(!str) return '';
    var c = str.replace(/^(?:Consultant\\s+Sheet|Data\\s+Sheet|Sheet|Verified\\s+Clinic\\s+Session|Verified\\s+Clinical\\s+Session|Verified\\s+Clinic|Verified\\s+Session|Verified)[^:]*:\\s*/gi, '').trim();
    if(days){
        var dt = days.trim().replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&');
        c = c.replace(new RegExp('^' + dt + '\\\\s*[·•–-]\\\\s*', 'i'), '').trim();
    }
    c = c.replace(/^(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?:\\s*(?:to|–|-|,)\\s*(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun))*|Daily)\\s*[·•–-]\\s*/i, '').trim();
    return c;
})"""

for root, dirs, files in os.walk('raazi-platform/out'):
    for fname in files:
        if not fname.endswith(('.html', '.js', '.json')):
            continue
        fpath = os.path.join(root, fname)
        try:
            with open(fpath, 'r', encoding='utf-8', errors='ignore') as fp:
                content = fp.read()
            
            orig = content

            # Clean raw occurrences of "Verified Clinic Session"
            content = content.replace('"scheduleNote":"Verified Clinic Session"', '"scheduleNote":""')
            content = content.replace('"scheduleNote": "Verified Clinic Session"', '"scheduleNote": ""')
            content = content.replace('Verified Clinic Session: ', '')
            content = content.replace('Verified Clinic Session:', '')

            # In JS chunks, replace isSystem check
            old_is_system = "const isSystem = rowNote.startsWith('Data Sheet') || rowNote.startsWith('legacy') || rowNote === 'approved' || rowNote === 'ot_day';"
            new_is_system = "const isSystem = !rowNote || rowNote.toLowerCase().includes('verified') || rowNote.toLowerCase().includes('sheet') || rowNote.toLowerCase().includes('legacy') || rowNote.toLowerCase().includes('approved') || rowNote === 'ot_day';"
            if old_is_system in content:
                content = content.replace(old_is_system, new_is_system)

            # In JS chunks, replace children: schedule.weeklyTimingDisplay with cleaned timing display
            old_weekly_child = 'children: schedule.weeklyTimingDisplay\n'
            new_weekly_child = f'children: {clean_display_code}(schedule.weeklyTimingDisplay, schedule.operatingDaysDisplay)\n'
            if old_weekly_child in content:
                content = content.replace(old_weekly_child, new_weekly_child)

            # Also check for minified/inline variant
            old_weekly_inline = 'children:schedule.weeklyTimingDisplay'
            new_weekly_inline = f'children:{clean_display_code}(schedule.weeklyTimingDisplay, schedule.operatingDaysDisplay)'
            if old_weekly_inline in content:
                content = content.replace(old_weekly_inline, new_weekly_inline)

            # Also check cleanTimingDisplay calls
            old_clean_call = 'children: (0,_lib_utils__WEBPACK_IMPORTED_MODULE_4__.cleanTimingDisplay)(schedule.weeklyTimingDisplay)'
            if old_clean_call in content:
                content = content.replace(old_clean_call, f'children: {clean_display_code}(schedule.weeklyTimingDisplay, schedule.operatingDaysDisplay)')

            if content != orig:
                with open(fpath, 'w', encoding='utf-8') as fp:
                    fp.write(content)
                modified_count += 1
                print(f"Patched: {fpath}")
        except Exception as e:
            print(f"Error on {fpath}: {e}")

print(f"Total files patched: {modified_count}")
