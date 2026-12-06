
const schedule = { weeklyTimingDisplay: 'Sun · 03:00 PM – 08:00 PM' };
const evalStr = "const obj = { children: (schedule.weeklyTimingDisplay ? schedule.weeklyTimingDisplay.replace(/^[^\\d]+[·\\xb7]\\s*/, '') : '') };";
eval(evalStr);
console.log('✓ Valid inside eval!');
const obj = eval("({ children: (schedule.weeklyTimingDisplay ? schedule.weeklyTimingDisplay.replace(/^[^\\d]+[·\\xb7]\\s*/, '') : '') })");
console.log('Evaluated result:', obj.children);
