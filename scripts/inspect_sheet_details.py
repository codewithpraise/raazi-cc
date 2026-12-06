import openpyxl

for fname in ['d:/raazi/data_sheet_1_1.xlsx', 'd:/raazi/Consultant Sheet For Abdul Rehman (1) (1).xlsx']:
    wb = openpyxl.load_workbook(fname, data_only=True)
    ws = wb['Cons. Sheet']
    print(f'=== {fname} ===')
    for r in range(2, ws.max_row + 1):
        name = str(ws.cell(r, 2).value or '').strip()
        spec = str(ws.cell(r, 3).value or '').strip()
        qual = str(ws.cell(r, 5).value or '').strip()
        for t in ['naveed', 'qurat', 'fraz', 'raina', 'bushra tariq', 'maimoona']:
            if t in name.lower():
                print(f'Row {r}: Name="{name}" | Spec="{spec}" | Qual="{qual}"')
