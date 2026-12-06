
const schedule = { weeklyTimingDisplay: 'Sun \xb7 03:00 PM – 08:00 PM' };
const res = (schedule.weeklyTimingDisplay ? schedule.weeklyTimingDisplay.replace(/^[^\d]+[·\xb7]\s*/, '') : '');
console.log('Result:', res);
if (res === '03:00 PM – 08:00 PM') {
    console.log('✓ PERFECT MATCH!');
}
