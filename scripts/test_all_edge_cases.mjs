const testCases = [
    { in: 'Sun · 03:00 PM – 08:00 PM', expected: '03:00 PM – 08:00 PM' },
    { in: 'Tue, Wed, Sat · 05:00 PM – 07:00 PM', expected: '05:00 PM – 07:00 PM' },
    { in: 'Mon to Sat · 04:00 PM – 06:00 PM', expected: '04:00 PM – 06:00 PM' },
    { in: 'اتوار · 03:00 PM – 08:00 PM', expected: '03:00 PM – 08:00 PM' },
    { in: '10:00 AM – 01:00 PM & 02:00 PM – 07:00 PM', expected: '10:00 AM – 01:00 PM & 02:00 PM – 07:00 PM' },
    { in: '07:00 PM – 10:00 PM (Fri) | OT Day (Sat)', expected: '07:00 PM – 10:00 PM (Fri) | OT Day (Sat)' },
    { in: null, expected: '' },
    { in: undefined, expected: '' },
    { in: '', expected: '' },
];

const clean = s => (s ? s.replace(/^[^\d]+[·\xb7]\s*/, '') : '');

let allOk = true;
for (const tc of testCases) {
    const out = clean(tc.in);
    const pass = out === tc.expected;
    if (!pass) {
        console.error(`FAIL: for "${tc.in}", got "${out}", expected "${tc.expected}"`);
        allOk = false;
    } else {
        console.log(`PASS: "${tc.in}" -> "${out}"`);
    }
}

if (allOk) {
    console.log('\n🎉 ALL EDGE CASES PASSED PERFECTLY!');
}
