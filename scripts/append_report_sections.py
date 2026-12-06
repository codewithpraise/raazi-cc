# Python script to append Sections 16 & 17 to REPORT.md

with open('REPORT.md', 'r', encoding='utf-8') as f:
    report = f.read()

with open('scripts/generated_report_section.md', 'r', encoding='utf-8') as f:
    sec16_tables = f.read()

sec17_content = """

---

### Section 17: YouTube IFrame Player API Hero Carousel Implementation (Patch J)

Per the client mandate modeled on PAF Hospital Islamabad's homepage video experience:
1. **Deferred API Loading (`https://www.youtube.com/iframe_api`)**:
   - The official YouTube IFrame Player API is loaded asynchronously upon component mount without blocking initial page rendering or Core Web Vitals (LCP/INP).
   - Global handler `window.onYouTubeIframeAPIReady` safely initialises the player.
2. **Programmatic Player Initialization**:
   - Target video ID: `0c7_AwrUvZk`.
   - Configuration parameters:
     ```json
     {
       "autoplay": 1,
       "mute": 1,
       "playsinline": 1,
       "rel": 0,
       "modestbranding": 0,
       "controls": 1,
       "enablejsapi": 1
     }
     ```
   - Complies with all client constraints: native player controls remain fully accessible (`controls: 1`), and no deprecated branding tricks or CSS overlay hacks are used.
3. **Auto-Advance on Video End (`advanceCarousel()`)**:
   - Subscribed to `onStateChange` listener. When `event.data === 0` (`YT.PlayerState.ENDED`), the carousel automatically advances from Slide 1 (video) to Slide 2 (image).
   - Memory & Bandwidth Hygiene: Current player instance is cleanly destroyed upon slide transition to free system bandwidth.
4. **Slide Progression Timing & End-of-Carousel Boundary**:
   - Image slides (Slides 2 to 5) auto-advance on a strict 5-second interval (`5000ms`).
   - Terminal Slide Behavior: When the 5th and final slide is reached, the carousel **stops completely** (no infinite wrapping, honoring Patch J.1).
5. **Interactive Controls & Fallback Safeguards**:
   - Manual arrow navigation immediately cancels any pending slide timers and advances/retreats without waiting.
   - Component Unmount: Timers and player instances are systematically garbage-collected in `useEffect` cleanup.
   - Graceful Fallback: If network restrictions or ad blockers prevent `iframe_api` from loading, a standard high-definition responsive iframe with visible play controls renders seamlessly without breaking the UI.
"""

full_addition = "\n\n---\n\n" + sec16_tables + sec17_content

report = report.strip() + full_addition + "\n"

with open('REPORT.md', 'w', encoding='utf-8') as f:
    f.write(report)

print("REPORT.md updated successfully with Sections 16 & 17.")
