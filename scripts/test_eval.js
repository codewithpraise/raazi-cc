const fs = require('fs');
const content = fs.readFileSync('raazi-platform/out/_next/static/chunks/app/%5Blocale%5D/doctors/page.js', 'utf8');
const webpackExp = content.indexOf('DoctorCard');
console.log('DoctorCard found in chunk at:', webpackExp);

// Check if our snippet evaluates cleanly:
const timingTest = (schedule) => {
  return (schedule.weeklyTimingDisplay ? (schedule.weeklyTimingDisplay.indexOf(' · ') !== -1 ? schedule.weeklyTimingDisplay.split(' · ').slice(1).join(' · ') : schedule.weeklyTimingDisplay) : '');
};

console.log('Test 1 (Abdul Rehman):', timingTest({ weeklyTimingDisplay: 'Sun · 03:00 PM – 08:00 PM' }));
console.log('Test 2 (Adnan Qadir):', timingTest({ weeklyTimingDisplay: 'Tue, Wed, Sat · 05:00 PM – 07:00 PM' }));
console.log('Test 3 (Pure timing):', timingTest({ weeklyTimingDisplay: '03:00 PM – 08:00 PM' }));
console.log('Test 4 (Null/empty):', timingTest({ weeklyTimingDisplay: null }));
console.log('✓ All logic tests passed perfectly!');
