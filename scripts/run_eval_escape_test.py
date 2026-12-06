import subprocess

test_script = """
const schedule = { weeklyTimingDisplay: 'Sun · 03:00 PM – 08:00 PM' };
const evalStr = "const obj = { children: (schedule.weeklyTimingDisplay ? schedule.weeklyTimingDisplay.replace(/^[^\\\\d]+[·\\\\xb7]\\\\s*/, '') : '') };";
eval(evalStr);
console.log('✓ Valid inside eval!');
const obj = eval("({ children: (schedule.weeklyTimingDisplay ? schedule.weeklyTimingDisplay.replace(/^[^\\\\d]+[·\\\\xb7]\\\\s*/, '') : '') })");
console.log('Evaluated result:', obj.children);
"""

with open('raazi-platform/scripts/test_eval_escape.mjs', 'w', encoding='utf-8') as f:
    f.write(test_script)

res = subprocess.run(['node', 'raazi-platform/scripts/test_eval_escape.mjs'], capture_output=True, text=True)
print(res.stdout)
if res.stderr:
    print('Error:', res.stderr)
