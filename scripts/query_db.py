import psycopg2

uri = os.environ.get("DATABASE_URI", "")
conn = psycopg2.connect(uri)
cur = conn.cursor()

# Query table doctors_opd_schedule
cur.execute("""
    SELECT d.id, d.name, COUNT(s.id) as shift_count
    FROM doctors d
    LEFT JOIN doctors_opd_schedule s ON s._parent_id = d.id
    GROUP BY d.id, d.name
    HAVING COUNT(s.id) > 2
    ORDER BY shift_count DESC
    LIMIT 20;
""")
rows = cur.fetchall()
print("Doctors with more than 2 shifts in doctors_opd_schedule:")
for r in rows:
    print(r)

# Check all shifts for the top doctor
if rows:
    top_doc_id = rows[0][0]
    cur.execute("""
        SELECT s.id, s.start_time, s.end_time, s.schedule_note, array_agg(days.value)
        FROM doctors_opd_schedule s
        LEFT JOIN doctors_opd_schedule_days days ON days.parent_id = s.id
        WHERE s._parent_id = %s
        GROUP BY s.id, s.start_time, s.end_time, s.schedule_note;
    """, (top_doc_id,))
    shifts = cur.fetchall()
    print(f"\nShifts for doctor {rows[0][1]} (ID {top_doc_id}):")
    for s in shifts:
        print(s)

conn.close()
