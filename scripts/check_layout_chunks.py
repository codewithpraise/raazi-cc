import os

f1 = r"d:\raazi\raazi-platform\out\_next\static\chunks\app\%5Blocale%5D\layout-12f15951f14b44d3.js"
f2 = r"d:\raazi\raazi-platform\out\_next\static\chunks\app\[locale]\layout-12f15951f14b44d3.js"
f3 = r"d:\raazi\raazi-platform\out\_next\static\chunks\app\%5Blocale%5D\error-2702cc2b789c3933.js"
f4 = r"d:\raazi\raazi-platform\out\_next\static\chunks\app\[locale]\error-2702cc2b789c3933.js"

print('f1 (%5Blocale%5D layout):', os.path.exists(f1))
print('f2 ([locale] layout):', os.path.exists(f2))
print('f3 (%5Blocale%5D error):', os.path.exists(f3))
print('f4 ([locale] error):', os.path.exists(f4))
