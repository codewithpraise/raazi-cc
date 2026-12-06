import sys

sys.stdout.reconfigure(encoding='utf-8')

with open('src/components/admin/WebsiteContentStudio.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Fix array splice TS strict checks
text = text.replace(
    'const [item] = updated.splice(index, 1)\n    updated.unshift(item)',
    'const [item] = updated.splice(index, 1)\n    if (item) updated.unshift(item)'
)
text = text.replace(
    'const [item] = updated.splice(index, 1)\n    updated.push(item)',
    'const [item] = updated.splice(index, 1)\n    if (item) updated.push(item)'
)
print("1. Fixed array splice null checks")

# 2. Fix footerVisionEn and footerVisionUr in buildFullStudioPayload
text = text.replace('footerVisionEn: visionEn,', 'footerVisionEn,')
text = text.replace('footerVisionUr: visionUr,', 'footerVisionUr,')
print("2. Fixed footerVision variables")

# 3. Extract renderCareersStudioContent and renderNewsStudioContent from inside useEffect
render_block_start = text.find('  // ═══════════════════════════════════════════════════════════════════════════\n  // REUSABLE DYNAMIC SECTION STUDIOS: CAREERS & NEWS')
render_block_end = text.find('\n    return () => {\n      isMounted = false\n    }\n  }, [])')

if render_block_start != -1 and render_block_end != -1:
    render_code = text[render_block_start:render_block_end]
    # Remove from inside useEffect
    text = text[:render_block_start] + text[render_block_end:]
    print("3. Extracted render_code from inside useEffect")
    
    # Place right before real return (
    real_return_marker = '  // Filtered sidebar items if user searches in sidebar'
    if real_return_marker in text:
        text = text.replace(real_return_marker, render_code + '\n\n' + real_return_marker, 1)
        print("4. Placed render_code right before component return")
    else:
        print("WARNING: real_return_marker not found!")
else:
    print("WARNING: render_block_start or render_block_end not found!")

with open('src/components/admin/WebsiteContentStudio.tsx', 'w', encoding='utf-8') as f:
    f.write(text)

print("Saved fixes")

