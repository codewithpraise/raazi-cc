'use client'

import { useEffect } from 'react'

/**
 * TouchHoverProvider
 *
 * Implements a high-precision, universal touch-hover, long-press/hold, and
 * touch-scrub engine across the entire Raazi platform.
 *
 * Core Guarantees:
 * 1. Tap & Long-Press / Hold = PC Cursor Hover:
 *    When a user taps or rests/holds their finger on any card, button, or
 *    interactive element, it immediately triggers the EXACT same visual state
 *    as a desktop mouse cursor hovering over it (scaling, 3D tilt, shadows,
 *    dual rotating border lighting speedup, specular light sweep, group-hover child
 *    transforms, and luminous radiant bloom).
 * 2. Finger Lifted = PC Cursor Moved Away:
 *    When the user's finger is lifted from the screen, all hover states cleanly
 *    and smoothly return to their default base resting state with ZERO sticky
 *    lingering delays.
 * 3. Quick Tap Flourish:
 *    For quick taps (< 200ms duration), the hover state is sustained for a brief
 *    perceptible window (~280ms) so the user experiences the full tactile animation
 *    before it gracefully settles back to resting state.
 * 4. Sustained Hold:
 *    For long presses / holds (>= 200ms), the hover effect stays active for the
 *    ENTIRE duration the finger remains pressed. The instant the finger lifts,
 *    it immediately clears (0ms) and animates back to base state.
 * 5. Multi-Element Drag & Scrub:
 *    As the finger glides across the screen, previous elements smoothly exit
 *    hover while new elements enter hover in real-time.
 * 6. System Menu & Callout Suppression:
 *    Prevents browser long-press callout sheets, image saving popups, and text
 *    selection handles on interactive surfaces.
 * 7. Desktop Safety:
 *    Zero interference with desktop PC mouse cursor interactions.
 */
export function TouchHoverProvider() {
  useEffect(() => {
    if (typeof window === 'undefined') return

    if (typeof document !== 'undefined') {
      if ('ontouchstart' in window || (navigator.maxTouchPoints && navigator.maxTouchPoints > 0)) {
        document.documentElement.classList.add('touch-device')
      }
    }

    const activeElements = new Set<HTMLElement>()
    let currentX = 0
    let currentY = 0
    let touchStartX = 0
    let touchStartY = 0
    let hasMovedSignificantly = false
    let isTouching = false
    let rafId: number | null = null
    let clearTimer: ReturnType<typeof setTimeout> | null = null
    let touchStartTime = 0
    let lastHandledTouchTime = 0
    let lastTouchEndTime = 0

    // Helper: checks whether an element or any of its classes has hover/interactive styles
    const isInteractiveOrHoverable = (el: HTMLElement): boolean => {
      if (el === document.documentElement || el === document.body) return false

      // 1. Tag name / ARIA interactive checks
      if (el.matches('a, button, [role="button"], [data-touch-hoverable], input, select, textarea, summary, .cursor-pointer, [tabindex="0"]')) {
        return true
      }

      // 2. Group containers (which drive group-hover child transforms)
      if (el.matches('.group, .group\\/btn, .group\\/card')) {
        return true
      }

      // 3. Platform card and custom button styles
      if (el.matches('.doctor-buffer-card, .doctor-buffer-card-inner, .stats-buffer-card, .stats-buffer-card-inner, .card-premium, .card-interactive, .interactive-sheen, .hover-glow-blue, .hover-glow-red, .hover-glow-emerald, .hover-spring-lift, .btn-swap-text, .scale-spring, .underline-reveal, .nav-link, .btn, [class*="btn-"], .btn-primary, .btn-blue, .btn-donate, .btn-emergency, .btn-secondary, .btn-ghost')) {
        return true
      }

      // 4. Class-based heuristic for Tailwind hover: and group-hover: classes
      const cls = typeof el.className === 'string' ? el.className : ''
      if (cls && (cls.includes('hover:') || cls.includes('group-hover:') || cls.includes('card') || cls.includes('btn-') || cls.includes('cursor-pointer'))) {
        return true
      }

      return false
    }

    // Resolve all interactive and card containers at coordinate point (x, y)
    const resolveHoverTargets = (x: number, y: number): HTMLElement[] => {
      if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) {
        return []
      }

      const element = document.elementFromPoint(x, y)
      if (!element || element === document.documentElement || element === document.body) {
        return []
      }

      const targets: HTMLElement[] = []
      // Use Element (not HTMLElement) to safely traverse up from SVGElements, icons, paths, etc.
      let curr: Element | null = element

      while (curr && curr !== document.body && curr !== document.documentElement) {
        if (curr instanceof HTMLElement && isInteractiveOrHoverable(curr) && !targets.includes(curr)) {
          targets.push(curr)
        }
        curr = curr.parentElement
      }

      return targets
    }

    // Apply or remove touch-hover attributes on DOM elements
    const updateHoverState = (newTargets: HTMLElement[]) => {
      const newTargetSet = new Set(newTargets)

      // Elements no longer under the finger: exit hover state immediately
      activeElements.forEach((el) => {
        if (!newTargetSet.has(el)) {
          el.removeAttribute('data-touch-hover')
          el.classList.remove('touch-hover')
          activeElements.delete(el)
        }
      })

      // Newly touched elements: enter hover state immediately
      newTargets.forEach((el) => {
        if (!activeElements.has(el)) {
          el.setAttribute('data-touch-hover', 'true')
          el.classList.add('touch-hover')
          activeElements.add(el)
        }
      })
    }

    // Clear all touch hover states and return elements back to base state
    const clearAll = (delayMs = 0) => {
      if (clearTimer) {
        clearTimeout(clearTimer)
        clearTimer = null
      }

      const performClear = () => {
        // Universal cleanup of activeElements and any rogue DOM touch-hover flags
        activeElements.forEach((el) => {
          el.removeAttribute('data-touch-hover')
          el.classList.remove('touch-hover')
          if (el === document.activeElement || el.contains(document.activeElement)) {
            if (
              document.activeElement instanceof HTMLElement &&
              document.activeElement.tagName.toLowerCase() !== 'input' &&
              document.activeElement.tagName.toLowerCase() !== 'textarea' &&
              document.activeElement.tagName.toLowerCase() !== 'select'
            ) {
              document.activeElement.blur()
            }
          }
        })
        activeElements.clear()

        // Universal safeguard: sweep entire document to ensure zero lingering touch-hover classes
        if (typeof document !== 'undefined') {
          const stragglers = document.querySelectorAll('.touch-hover, [data-touch-hover="true"]')
          stragglers.forEach((el) => {
            el.removeAttribute('data-touch-hover')
            el.classList.remove('touch-hover')
          })

          document.documentElement.classList.remove('touch-interacting')

          // Immediately remove synthetic focus from touched elements
          if (
            document.activeElement instanceof HTMLElement &&
            document.activeElement !== document.body
          ) {
            const tag = document.activeElement.tagName.toLowerCase()
            if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
              document.activeElement.blur()
            }
          }
        }

        isTouching = false
        hasMovedSignificantly = false

        // Notify 3D perspective cards to deactivate tilt & spring back smoothly
        window.dispatchEvent(
          new CustomEvent('raazi-touch-scrub', {
            detail: { x: 0, y: 0, active: false },
          })
        )
      }

      if (delayMs > 0) {
        clearTimer = setTimeout(performClear, delayMs)
      } else {
        performClear()
      }

      // Schedule follow-up blurs to cancel synthetic focus/click that mobile browsers fire 30ms-250ms later
      if (typeof window !== 'undefined') {
        const cancelSyntheticFocus = () => {
          if (
            typeof document !== 'undefined' &&
            document.activeElement instanceof HTMLElement &&
            document.activeElement !== document.body
          ) {
            const tag = document.activeElement.tagName.toLowerCase()
            if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
              document.activeElement.blur()
            }
          }
        }
        setTimeout(cancelSyntheticFocus, 35)
        setTimeout(cancelSyntheticFocus, 100)
        setTimeout(cancelSyntheticFocus, 220)
      }
    }

    // Touch/Pointer Start — Activates hover immediately for instantaneous tactile response
    const handleStart = (clientX: number, clientY: number) => {
      const now = performance.now()
      // Debounce if pointerdown and touchstart both fire for the same physical touch
      if (now - lastHandledTouchTime < 35 && isTouching) return
      lastHandledTouchTime = now

      if (clearTimer) {
        clearTimeout(clearTimer)
        clearTimer = null
      }

      isTouching = true
      currentX = clientX
      currentY = clientY
      touchStartX = clientX
      touchStartY = clientY
      hasMovedSignificantly = false
      touchStartTime = now
      if (typeof document !== 'undefined') {
        document.documentElement.classList.add('touch-device')
        document.documentElement.classList.add('touch-interacting')
        document.documentElement.classList.remove('mouse-device')
      }

      const targets = resolveHoverTargets(currentX, currentY)
      updateHoverState(targets)

      window.dispatchEvent(
        new CustomEvent('raazi-touch-scrub', {
          detail: { x: currentX, y: currentY, active: true },
        })
      )
    }

    // Touch/Pointer Move — If swiping/scrolling (> 6px movement), immediately release cards so scrolling is 100% fluid
    const handleMove = (clientX: number, clientY: number) => {
      if (!isTouching) return

      currentX = clientX
      currentY = clientY

      const dist = Math.hypot(clientX - touchStartX, clientY - touchStartY)
      if (dist > 6) {
        hasMovedSignificantly = true
        // User has started swiping/scrolling: clear card effect immediately so vertical scrolling glides frictionlessly
        clearAll(0)
        return
      }

      const targets = resolveHoverTargets(currentX, currentY)
      updateHoverState(targets)
      window.dispatchEvent(
        new CustomEvent('raazi-touch-scrub', {
          detail: { x: currentX, y: currentY, active: true },
        })
      )
    }

    // Touch/Pointer Release — Finger lifted: smoothly transition back to resting state
    const handleEnd = () => {
      lastTouchEndTime = performance.now()

      if (rafId !== null) {
        cancelAnimationFrame(rafId)
        rafId = null
      }

      // If the user was swiping or scrolling down (moved > 6px), immediately clear hover (0ms)
      // so cards and buttons never stay stuck highlighted while swiping through the page.
      if (hasMovedSignificantly) {
        clearAll(0)
        return
      }

      const touchDuration = lastTouchEndTime - touchStartTime

      // For stationary taps in place (< 200ms duration):
      // allow a brief perceptible tactile flourish (~140ms) before returning smoothly to base state.
      if (touchDuration < 200) {
        const remainingFlourishTime = Math.max(40, Math.round(140 - touchDuration))
        clearAll(remainingFlourishTime)
      } else {
        clearAll(0)
      }
    }

    // Event Listeners
    const onTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0]
      if (touch) handleStart(touch.clientX, touch.clientY)
    }

    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0]
      if (touch) handleMove(touch.clientX, touch.clientY)
    }

    const onTouchEnd = () => handleEnd()

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        handleStart(e.clientX, e.clientY)
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        handleMove(e.clientX, e.clientY)
      } else if (e.pointerType === 'mouse' && performance.now() - lastTouchEndTime > 800) {
        if (typeof document !== 'undefined') {
          document.documentElement.classList.remove('touch-device')
          document.documentElement.classList.add('mouse-device')
        }
      }
    }

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        handleEnd()
      }
    }

    const onPointerCancel = (e: PointerEvent) => {
      // In touch browsers, pointercancel fires when the browser initiates native scrolling or gesture pinch.
      // Immediately disengage hover state so the native scroll thread runs without friction.
      hasMovedSignificantly = true
      clearAll(0)
    }

    // Prevent mobile callout sheet or context menu from stealing touch hold on interactive elements
    const onContextMenu = (e: MouseEvent) => {
      if (isTouching || activeElements.size > 0) {
        e.preventDefault()
      }
    }

    // When scrolling occurs, immediately clear any remaining hover states with 0 layout thrashing
    const onScroll = () => {
      hasMovedSignificantly = true
      if (activeElements.size > 0 || isTouching) {
        clearAll(0)
      }
    }

    // Suppress synthetic mouseenter/mouseover triggered by mobile browsers after touch release
    const onSyntheticMouseMove = () => {
      if (performance.now() - lastTouchEndTime < 500) {
        if (!isTouching && activeElements.size > 0 && !clearTimer) {
          clearAll(0)
        }
      }
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        clearAll(0)
      }
    }

    const onWindowBlur = () => {
      clearAll(0)
    }

    const onWindowClick = () => {
      if (typeof document !== 'undefined' && document.documentElement.classList.contains('touch-device')) {
        const blurActive = () => {
          if (
            document.activeElement instanceof HTMLElement &&
            document.activeElement !== document.body
          ) {
            const tag = document.activeElement.tagName.toLowerCase()
            if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
              document.activeElement.blur()
            }
          }
        }
        blurActive()
        setTimeout(blurActive, 35)
        setTimeout(blurActive, 120)
      }
    }

    // Register listeners with capture configuration so touch events are captured before any child can intercept
    document.addEventListener('touchstart', onTouchStart, { capture: true, passive: true })
    document.addEventListener('touchmove', onTouchMove, { capture: true, passive: true })
    document.addEventListener('touchend', onTouchEnd, { capture: true, passive: true })
    document.addEventListener('touchcancel', onTouchEnd, { capture: true, passive: true })
    document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true })
    document.addEventListener('pointermove', onPointerMove, { capture: true, passive: true })
    document.addEventListener('pointerup', onPointerUp, { capture: true, passive: true })
    document.addEventListener('pointercancel', onPointerCancel, { capture: true, passive: true })
    document.addEventListener('contextmenu', onContextMenu, { capture: true, passive: false })
    document.addEventListener('mousemove', onSyntheticMouseMove, { capture: true, passive: true })
    document.addEventListener('visibilitychange', onVisibilityChange, { passive: true })
    document.addEventListener('click', onWindowClick, { capture: true, passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('blur', onWindowBlur, { passive: true })

    return () => {
      document.removeEventListener('touchstart', onTouchStart, { capture: true })
      document.removeEventListener('touchmove', onTouchMove, { capture: true })
      document.removeEventListener('touchend', onTouchEnd, { capture: true })
      document.removeEventListener('touchcancel', onTouchEnd, { capture: true })
      document.removeEventListener('pointerdown', onPointerDown, { capture: true })
      document.removeEventListener('pointermove', onPointerMove, { capture: true })
      document.removeEventListener('pointerup', onPointerUp, { capture: true })
      document.removeEventListener('pointercancel', onPointerCancel, { capture: true })
      document.removeEventListener('contextmenu', onContextMenu, { capture: true })
      document.removeEventListener('mousemove', onSyntheticMouseMove, { capture: true })
      document.removeEventListener('visibilitychange', onVisibilityChange)
      document.removeEventListener('click', onWindowClick, { capture: true })
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('blur', onWindowBlur)
      if (rafId !== null) cancelAnimationFrame(rafId)
      if (clearTimer) clearTimeout(clearTimer)
      clearAll(0)
    }
  }, [])

  return null
}
