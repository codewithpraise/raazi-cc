import openpyxl

wb = openpyxl.load_workbook('d:/raazi/raazi data (Chandni Chowk)/data_sheet_1_1.xlsx', data_only=True)
for s in wb.sheetnames:
    ws = wb[s]
    for r_idx, row in enumerate(ws.iter_rows(values_only=True), start=1):
        vals = [str(c) for c in row if c is not None]
        line = ' | '.join(vals)
        if any(k in line.lower() for k in ['prof', 'asso', 'asst', 'assistant', 'associate']):
            print(f"[{s} R{r_idx}]: {line}")
