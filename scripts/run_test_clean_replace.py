import subprocess

test_js = """
const schedule = { weeklyTimingDisplay: 'Sun \\xb7 03:00 PM – 08:00 PM' };
const res = (schedule.weeklyTimingDisplay ? schedule.weeklyTimingDisplay.replace(/^[^\\d]+[·\\xb7]\\s*/, '') : '');
console.log('Result:', res);
if (res === '03:00 PM – 08:00 PM') {
    console.log('✓ PERFECT MATCH!');
}
"""

with open('raazi-platform/scripts/test_clean_replace.mjs', 'w', encoding='utf-8') as f:
    f.write(test_js)

res = subprocess.run(['node', 'raazi-platform/scripts/test_clean_replace.mjs'], capture_output=True, text=True)
print(res.stdout)
if res.stderr:
    print('Error:', res.stderr)
