import openpyxl, glob, os

files = glob.glob('d:/raazi/**/*.xlsx', recursive=True)
print(f"Searching in {len(files)} files...")
for f in files:
    try:
        wb = openpyxl.load_workbook(f, data_only=True)
        for s in wb.sheetnames:
            ws = wb[s]
            for r_idx, row in enumerate(ws.iter_rows(values_only=True), start=1):
                vals = [str(c) for c in row if c is not None]
                line = ' | '.join(vals)
                if 'hidayat' in line.lower() or 'club' in line.lower() or 'prosthetic' in line.lower() or 'orthotic' in line.lower():
                    print(f"[{os.path.basename(f)} -> {s} row {r_idx}]: {line}")
    except Exception as e:
        print(f"Error {f}: {e}")
