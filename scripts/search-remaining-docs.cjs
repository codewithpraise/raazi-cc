const fs = require('fs');
const path = require('path');

const targetDocs = ['irfan', 'mudassira', 'afridi', 'naveed-sarwar', 'waqar'];

const filesToSearch = [
  'd:/raazi/master_doctors_processed.json',
  'd:/raazi/parsed_doctors_raw.json',
  'd:/raazi/doctors_inventory.json',
  'd:/raazi/doctors_cards_ocr.json',
  'd:/raazi/raazi-platform/scratch/full_audit_data.json',
  'd:/raazi/raazi-platform/scratch/doctors_updated.json',
];

for (const fp of filesToSearch) {
  if (!fs.existsSync(fp)) continue;
  try {
    const content = fs.readFileSync(fp, 'utf8');
    for (const t of targetDocs) {
      if (content.toLowerCase().includes(t)) {
        console.log(`Found "${t}" in ${fp}`);
      }
    }
  } catch {}
}

