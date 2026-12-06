const fs = require('fs');

const path = 'd:/raazi/raazi-platform/src/components/navigation/Header.tsx';
let content = fs.readFileSync(path, 'utf8');

const target = `{isUrdu ? 'راولپنڈی · غیر منافع بخش طبی خدمت' : 'Rawalpindi · Not-for-Profit'}`;
if (!content.includes(target)) {
  console.error('Target not found in Header.tsx');
  process.exit(1);
}

const replacement = `{isUrdu ? (
                  <>
                    <span className="text-black dark:text-white">راولپنڈی</span>
                    <span className="text-[#0061af] dark:text-sky-400"> · غیر منافع بخش طبی خدمت</span>
                  </>
                ) : (
                  <>
                    <span className="text-black dark:text-white">Rawalpindi</span>
                    <span className="text-[#0061af] dark:text-sky-400"> · Not-for-Profit</span>
                  </>
                )}`;

// Also remove text-[#0061af] dark:text-sky-400 from parent span so that child colors take effect
content = content.replace(
  `'text-[9px] sm:text-[11px] font-semibold text-[#0061af] dark:text-sky-400 tracking-wider whitespace-nowrap hidden xs:inline'`,
  `'text-[9px] sm:text-[11px] font-semibold tracking-wider whitespace-nowrap hidden xs:inline'`
);

content = content.replace(target, replacement);
fs.writeFileSync(path, content, 'utf8');
console.log('Successfully updated Header.tsx');

