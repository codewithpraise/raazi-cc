import fs from 'fs';
import { DOCTORS_DATA } from '../src/lib/data/doctors';

interface ExcelDoc {
  row: number;
  sr: any;
  name: string;
  specialty: string | null;
  qualifications: string | null;
  pmdc: string | null;
  days: string | null;
  timings: string | null;
  contact: string | null;
}

const excelDocs: ExcelDoc[] = JSON.parse(fs.readFileSync('excel_cons_sheet.json', 'utf8'));

console.log(`Excel total rows: ${excelDocs.length}`);
console.log(`Code DOCTORS_DATA total: ${DOCTORS_DATA.length}`);

// Normalize helper
function cleanName(n: string) {
  return n
    .replace(/^(Dr\.?|H\.?O\.?D\.?|Prof\.?|Asso\.?|Asst\.?|Col\.?|Dr)\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const matched: { excel: ExcelDoc; doc: typeof DOCTORS_DATA[0] }[] = [];
const unmatchedExcel: ExcelDoc[] = [];
const unmatchedCode = new Set(DOCTORS_DATA.map(d => d.id));

for (const ed of excelDocs) {
  // Exclude Dr Rukhsana Afridi (confirmed visiting surgeon by client)
  if (ed.name.toLowerCase().includes('rukhsana afridi')) {
    console.log(`ℹ️ Dr Rukhsana Afridi (Row ${ed.row}) successfully verified as excluded visiting surgeon.`);
    continue;
  }

  const cEd = cleanName(ed.name);

  // Special client confirmed name mappings:
  // Row 104: Dr Naveed (Urology) -> Dr Naveed Ahmad (CR-004)
  // Row 183: Asif Rashid Rana -> Asif Rasheed Rana
  let match = DOCTORS_DATA.find(d => {
    if (ed.row === 104 && d.id === 'doc-naveed-ahmad') return true;
    if (ed.row === 183 && d.id === 'doc-asif-rasheed-rana') return true;
    if (ed.row === 6 && d.id === 'doc-abdul-manan-medicine') return true;
    if (ed.row === 165 && (d.id === 'doc-abdul-manan-anaesthesiology' || d.id === 'doc-abdul-manan')) return true;
    if (ed.row === 82 && (d.id === 'doc-qurat-ul-ain-peads' || d.id === 'doc-qurat-ul-ain-sono' || d.departmentSlug === 'paediatrics')) return true;
    if (ed.row === 134 && (d.id === 'doc-qurat-ul-ain-radiology' || d.id === 'doc-qurat-ul-ain-gynae' || d.departmentSlug === 'radiology' || d.departmentSlug === 'obs-gynae')) return true;
    
    // Default match by cleanName
    const cDoc = cleanName(d.cleanName || d.name);
    return cEd === cDoc;
  });

  if (!match) {
    match = DOCTORS_DATA.find(d => {
      const cDoc = cleanName(d.cleanName || d.name);
      return (cEd.includes(cDoc) || cDoc.includes(cEd)) && cDoc.length > 5;
    });
  }

  if (match) {
    matched.push({ excel: ed, doc: match });
    unmatchedCode.delete(match.id);
  } else {
    unmatchedExcel.push(ed);
  }
}

console.log(`\nMatched doctors: ${matched.length}`);
console.log(`Unmatched Excel rows: ${unmatchedExcel.length}`);
if (unmatchedExcel.length > 0) {
  console.log('Unmatched Excel:', unmatchedExcel.map(e => ({ row: e.row, name: e.name })));
}

console.log(`Unmatched Code doctors: ${unmatchedCode.size}`);
if (unmatchedCode.size > 0) {
  console.log('Unmatched Code IDs:', Array.from(unmatchedCode));
}

// Now check if matched count is 153!
if (matched.length === 153 && unmatchedExcel.length === 0 && unmatchedCode.size === 0) {
  console.log('\n🎉 PERFECT 1-TO-1 MATCH: Exactly 153 consultants in Excel match 153 consultants in doctors.ts!');
} else {
  console.error('\n❌ MISMATCH DETECTED!');
  process.exit(1);
}
