import openpyxl
import re
import json

# Load excel sheets
wb1 = openpyxl.load_workbook('d:/raazi/data_sheet_1_1.xlsx', data_only=True)
wb2 = openpyxl.load_workbook('d:/raazi/Consultant Sheet For Abdul Rehman (1) (1).xlsx', data_only=True)

print("Scanning workbook 1 (data_sheet_1_1.xlsx):")
titles_found_1 = {}
for sheet_name in wb1.sheetnames:
    ws = wb1[sheet_name]
    for r in range(1, ws.max_row + 1):
        for c in range(1, ws.max_column + 1):
            val = str(ws.cell(r, c).value or '').strip()
            # Look for title keywords
            if any(k in val.lower() for k in ['prof', 'brig', 'hod', 'h.o.d', 'mr.', 'ms.', 'asso', 'asst']):
                # Filter out header labels
                if val.lower() not in ['prof', 'brig', 'hod', 'mr', 'ms', 'designation', 'designation / qualification', 'qualification']:
                    titles_found_1.setdefault(sheet_name, []).append((r, c, val))

print("Scanning workbook 2 (Consultant Sheet For Abdul Rehman (1) (1).xlsx):")
titles_found_2 = {}
for sheet_name in wb2.sheetnames:
    ws = wb2[sheet_name]
    for r in range(1, ws.max_row + 1):
        for c in range(1, ws.max_column + 1):
            val = str(ws.cell(r, c).value or '').strip()
            if any(k in val.lower() for k in ['prof', 'brig', 'hod', 'h.o.d', 'mr.', 'ms.', 'asso', 'asst']):
                if val.lower() not in ['prof', 'brig', 'hod', 'mr', 'ms', 'designation', 'designation / qualification', 'qualification']:
                    titles_found_2.setdefault(sheet_name, []).append((r, c, val))

print("\n--- Titles in Workbook 1 ---")
for s, items in titles_found_1.items():
    print(f"Sheet {s}: {len(items)} items")
    for r, c, val in items[:15]:
        print(f"  R{r}C{c}: {val}")

print("\n--- Titles in Workbook 2 ---")
for s, items in titles_found_2.items():
    print(f"Sheet {s}: {len(items)} items")
    for r, c, val in items[:15]:
        print(f"  R{r}C{c}: {val}")
