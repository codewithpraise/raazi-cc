const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'src', 'lib', 'data', 'doctors.ts');
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  /"id":\s*"doc-qurat-ul-ain-peads"[\s\S]*?"portraitUrl":\s*"[^"]*"/,
  (match) => {
    return match
      .replace(/"hasImage":\s*true/, '"hasImage": false')
      .replace(/"imageUrl":\s*"[^"]*"/, '"imageUrl": null')
      .replace(/"cardImageUrl":\s*"[^"]*"/, '"cardImageUrl": null')
      .replace(/"portraitUrl":\s*"[^"]*"/, '"portraitUrl": null');
  }
);

content = content.replace(
  /"id":\s*"doc-qurat-ul-ain-radiology"[\s\S]*?"portraitUrl":\s*"[^"]*"/,
  (match) => {
    return match
      .replace(/"hasImage":\s*true/, '"hasImage": false')
      .replace(/"imageUrl":\s*"[^"]*"/, '"imageUrl": null')
      .replace(/"cardImageUrl":\s*"[^"]*"/, '"cardImageUrl": null')
      .replace(/"portraitUrl":\s*"[^"]*"/, '"portraitUrl": null');
  }
);

fs.writeFileSync(file, content, 'utf8');
console.log('Successfully updated doctors.ts for both Dr Qurat Ul Ains');
