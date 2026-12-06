# RULE: 02-RAAZI-DESIGN — VISUAL SYSTEM, DARK MODE, TYPOGRAPHY, & MICRO-INTERACTIONS

1. **Design System Protection**:
   - The established Raazi digital aesthetic is the design source of truth.
   - Do NOT allow legacy client UI guidelines or old WordPress templates to override the modern hospital visual architecture.
2. **Color Tokens**:
   - Primary: Clinical Royal Blue `#0B4F9E`, Deep Navy `#052E5C`
   - Emergency / Action: Crimson `#C8102E`, Ruby `#9b0d23`
   - Dark Mode Surfaces: Obsidian Charcoal `#121215`, Deep Void `#09090C`
   - Dark Mode Borders: Sharp `#27272A` / `zinc-800`
3. **Typography**:
   - English: `Inter` for functional data, `Playfair Display` for editorial elegance.
   - Urdu: `Noto Nastaliq Urdu` with increased line-height (`leading-[1.65]`) and zero-peeking containers on kinetic buttons.
4. **Motion & Interaction**:
   - Smart sticky header: hides on downward scroll past 70px (`delta > 2`), instantly reappears on any upward scroll (`delta < 0`).
   - Universal 220ms ease-out button hover transitions with subtle scale `[1.01]` and elevation.
