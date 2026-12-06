const daysLabel = 'Sun';
const timeRange = '03:00 PM – 08:00 PM';
const weeklyTimingDisplay = ''.concat(daysLabel, ' \xb7 ').concat(timeRange);
console.log('weeklyTimingDisplay:', weeklyTimingDisplay);
console.log('indexOf space-dot-space:', weeklyTimingDisplay.indexOf(' \xb7 '));
console.log('char codes:', Array.from(weeklyTimingDisplay).map(c => c.charCodeAt(0)));
