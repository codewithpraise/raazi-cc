const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'src', 'components', 'admin', 'WebsiteContentStudio.tsx');
let content = fs.readFileSync(file, 'utf8');

// 1. Modal editingDoctor
content = content.replace(
  `label="Official Consultant Photograph (Change or Remove Image)"`,
  `fallbackUrl={editingDoctor.gender === 'female' ? '/media/doctors/portraits-normalized/female-demi.webp' : '/media/doctors/portraits-normalized/male-demi.webp'}\r\n                              label="Official Consultant Photograph (Change or Remove Image)"`
);

// 2. Doctor roster row
content = content.replace(
  `label={\`Photo for \${doc.name}\`}`,
  `fallbackUrl={doc.gender === 'female' ? '/media/doctors/portraits-normalized/female-demi.webp' : '/media/doctors/portraits-normalized/male-demi.webp'}\r\n                              label={\`Photo for \${doc.name}\`}`
);

fs.writeFileSync(file, content, 'utf8');
console.log('Successfully patched WebsiteContentStudio.tsx fallbackUrl');

