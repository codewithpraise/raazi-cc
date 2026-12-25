#!/usr/bin/env python3
"""
Safely migrates standalone Urdu spelling 'راضی' -> 'رازی' across repo text/JSON/PHP/TS files.
Preserves compound Urdu words containing 'راضی' as a substring (e.g., 'اراضی' = land, 'ناراضی', 'مرضی').
Usage:
  python scripts/fix_urdu_raazi_spelling.py --dry-run
  python scripts/fix_urdu_raazi_spelling.py
"""
import argparse
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INCLUDE_DIRS = ["src", "public", "tests", "scripts"]
INCLUDE_EXTS = {
    ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs",
    ".json", ".php", ".md", ".txt", ".html", ".css",
}
SKIP_DIRS = {"node_modules", ".next", "out", ".git", ".schedule_backups", ".appointment_backups"}

# Standalone 'راضی' not immediately preceded or followed by any Arabic/Urdu letter
# Note: Arabic letter ranges + ZWNJ/tatweel guard while allowing spaces/punctuation/quotes/digits.
URDU_LETTER_CLASS = r"\u0621-\u063A\u0641-\u064A\u066E-\u06D3\u06D5\u06FA-\u06FC"
PATTERN = re.compile(rf"(?<![{URDU_LETTER_CLASS}])راضی(?![{URDU_LETTER_CLASS}])")
COMPOUND_PATTERN = re.compile(rf"[{URDU_LETTER_CLASS}]+راضی|راضی[{URDU_LETTER_CLASS}]+")


def iter_files():
    for d in INCLUDE_DIRS:
        base = ROOT / d
        if not base.exists():
            continue
        for dirpath, dirnames, filenames in os.walk(base):
            dirnames[:] = [dn for dn in dirnames if dn not in SKIP_DIRS]
            for fn in filenames:
                p = Path(dirpath) / fn
                if p.suffix.lower() not in INCLUDE_EXTS:
                    continue
                if p.name == "fix_urdu_raazi_spelling.py":
                    continue
                # Never mutate live runtime stores (only seed/baseline/code files)
                if p.name in {
                    "appointments_store.json",
                    ".permanent_vault_appointments.json",
                    "studio_content.json",
                    ".permanent_vault_studio.json",
                    "doctor_overrides.json",
                    ".permanent_vault_overrides.json",
                }:
                    continue
                yield p


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    total_replacements = 0
    changed_files = 0
    preserved_compounds = []

    for p in sorted(iter_files()):
        try:
            text = p.read_text(encoding="utf-8")
        except Exception:
            continue

        for cm in COMPOUND_PATTERN.finditer(text):
            preserved_compounds.append((str(p.relative_to(ROOT)), cm.group(0)))

        new_text, count = PATTERN.subn("رازی", text)
        if count > 0:
            changed_files += 1
            total_replacements += count
            print(f"{'[DRY]' if args.dry_run else '[FIX]'} {p.relative_to(ROOT)}: {count} replacement(s)")
            if not args.dry_run:
                p.write_text(new_text, encoding="utf-8", newline="")

    print(f"\nSummary: {changed_files} file(s), {total_replacements} standalone replacement(s).")
    if preserved_compounds:
        print(f"Preserved {len(preserved_compounds)} compound word match(es):")
        for rel, word in preserved_compounds[:20]:
            print(f"  [KEEP] {rel}: {word}")


if __name__ == "__main__":
    sys.exit(main() or 0)
