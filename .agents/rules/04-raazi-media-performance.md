# RULE: 04-RAAZI-MEDIA-PERFORMANCE — ASSET PIPELINE, PRIVACY, & OPTIMIZATION

1. **Patient Privacy Screening**:
   - Before publishing any hospital image, check for: patient faces without consent, patient names, MR numbers, CNIC, phone numbers, medical charts, or whiteboards.
   - Never publish sensitive or clinical charts from Drive raw assets.
2. **Asset Optimization**:
   - Modern formats: WebP / AVIF.
   - Max hero dimensions scaled appropriately; no raw 10MB+ images served to mobile users.
   - Favicons: generated from official emblem `/media/branding/alkhidmat-raazi-hospital-logo.png` with trimmed square bounds.
