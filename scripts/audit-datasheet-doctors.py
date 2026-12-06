import openpyxl, io, json, sys, re

sys.stdout.reconfigure(encoding='utf-8')

with open('D:/raazi/data sheet 1.1', 'rb') as f:
    wb = openpyxl.load_workbook(io.BytesIO(f.read()), data_only=True)

sheets = wb.sheetnames
print("Workbook sheets:", sheets)

all_sheet_records = {}

for sname in sheets:
    s = wb[sname]
    records = []
    headers = [str(s.cell(1, c).value or '').strip() for c in range(1, s.max_column + 1)]
    for r in range(2, s.max_row + 1):
        row_vals = [s.cell(r, c).value for c in range(1, s.max_column + 1)]
        if not any(row_vals):
            continue
        record = {}
        for c, h in enumerate(headers):
            val = row_vals[c] if c < len(row_vals) else None
            record[h or f"col_{c+1}"] = str(val).strip() if val is not None else ""
        records.append(record)
    all_sheet_records[sname] = records
    print(f"Sheet '{sname}': {len(records)} rows")

with open('D:/raazi/raazi-platform/scripts/datasheet_1_1_extracted.json', 'w', encoding='utf-8') as out:
    json.dump(all_sheet_records, out, ensure_ascii=False, indent=2)

print("Saved to scripts/datasheet_1_1_extracted.json")

