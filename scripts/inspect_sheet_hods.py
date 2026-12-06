import openpyxl

wb = openpyxl.load_workbook('../data_sheet_1_1.xlsx', data_only=True)
sheet = wb['Cons. Sheet']

headers = [str(cell.value).strip() if cell.value is not None else '' for cell in sheet[1]]
print("Headers:", headers)

col_map = {h: idx for idx, h in enumerate(headers)}
name_col = col_map.get('Name')
spec_col = col_map.get('SPECALITY')
days_col = col_map.get('Days OPD')
time_col = col_map.get('OPD Timing')

names = ['Hassaan', 'Riaz', 'Naveed', 'Raffia', 'Madiha', 'Saqib', 'Lubna']

for row in sheet.iter_rows(min_row=2, values_only=True):
    name = str(row[name_col]) if row[name_col] is not None else ''
    for n in names:
        if n.lower() in name.lower():
            spec = row[spec_col]
            days = row[days_col]
            tim = row[time_col]
            print(f"Name: {name} | Specialty: {spec} | Days: {days} | Timings: {tim}")
            break
