import fs from 'fs';

const css = fs.readFileSync('node_modules/@payloadcms/ui/dist/styles.css', 'utf8');

const darkRegex = /html\[data-theme=['"]?dark['"]?\]\s*\{([^}]*)\}/;
const lightRegex = /html\[data-theme=['"]?light['"]?\]\s*\{([^}]*)\}/;

const darkMatch = css.match(darkRegex);
const lightMatch = css.match(lightRegex);

console.log('--- DARK THEME VARS (first 10) ---');
if (darkMatch) {
  console.log(darkMatch[1].split(';').slice(0, 10).join('\n'));
} else {
  console.log('No dark match');
}

console.log('\n--- LIGHT THEME VARS (first 10) ---');
if (lightMatch) {
  console.log(lightMatch[1].split(';').slice(0, 10).join('\n'));
} else {
  console.log('No light match');
}
