# Script to update HeroSection.tsx with Patch J YouTube IFrame Player API

with open('src/components/sections/HeroSection.tsx', 'r', encoding='utf-8') as f:
    code = f.read()

# 1. Add global Window declaration if not present
window_decl = """declare global {
  interface Window {
    YT?: any
    onYouTubeIframeAPIReady?: (() => void) | undefined
  }
}
"""

if "declare global {" not in code:
    code = code.replace("interface HeroSectionProps {", window_decl + "\ninterface HeroSectionProps {", 1)

# 2. Replace carousel state & effects
old_carousel_logic = """  // Carousel state
  const [currentSlide, setCurrentSlide] = useState(0)

  // Close suggestions when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSuggestionsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // ── SLIDE 0 (VIDEO): Plays fully before advancing to images ──
  useEffect(() => {
    if (currentSlide !== 0) return

    // Fallback safety timeout for full video duration (409s)
    const videoDurationTimer = setTimeout(() => {
      setCurrentSlide(1)
    }, 409000)

    // Listen for YouTube IFrame API onStateChange message: event 0 = YT.PlayerState.ENDED
    function handleYouTubeStateChange(event: MessageEvent) {
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data
        if (data && (data.event === 'onStateChange' || typeof data.info === 'number')) {
          // State 0 is ENDED in YouTube Player API
          if (data.info === 0) {
            setCurrentSlide(1)
          }
        }
      } catch {
        // Non-JSON message from external extensions
      }
    }

    window.addEventListener('message', handleYouTubeStateChange)

    return () => {
      clearTimeout(videoDurationTimer)
      window.removeEventListener('message', handleYouTubeStateChange)
    }
  }, [currentSlide])

  // ── SLIDES 1+ (IMAGES): Auto-advance with 5 second intervals ──
  useEffect(() => {
    // When on video slide, do not auto-advance with 5s timer
    if (currentSlide === 0) return

    // When reaching the last slide, stop
    if (currentSlide >= HERO_SLIDES.length - 1) return

    const timer = setInterval(() => {
      setCurrentSlide((prev) => {
        if (prev > 0 && prev < HERO_SLIDES.length - 1) {
          return prev + 1
        }
        return prev
      })
    }, 5000)

    return () => clearInterval(timer)
  }, [currentSlide])

  const handlePrevSlide = () => {
    setCurrentSlide((prev) => Math.max(0, prev - 1))
  }

  const handleNextSlide = () => {
    setCurrentSlide((prev) => Math.min(HERO_SLIDES.length - 1, prev + 1))
  }"""

new_carousel_logic = """  // Carousel state
  const [currentSlide, setCurrentSlide] = useState(0)
  const [isYtApiLoaded, setIsYtApiLoaded] = useState(false)
  const [useFallbackEmbed, setUseFallbackEmbed] = useState(false)
  const playerRef = useRef<any>(null)
  const slideTimerRef = useRef<NodeJS.Timeout | null>(null)

  // Close suggestions when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSuggestionsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // ── PATCH J: ADVANCE CAROUSEL LOGIC ──
  const advanceCarousel = useCallback(() => {
    if (slideTimerRef.current) {
      clearTimeout(slideTimerRef.current)
      slideTimerRef.current = null
    }

    setCurrentSlide((prev) => {
      const next = prev + 1
      if (next >= HERO_SLIDES.length) {
        // Stop at last slide — NO infinite loop per Patch J.1
        return prev
      }

      // If moving to an image slide, auto-advance after 5 seconds
      if (HERO_SLIDES[next].type === 'image' && next < HERO_SLIDES.length - 1) {
        slideTimerRef.current = setTimeout(() => {
          advanceCarousel()
        }, 5000)
      }

      return next
    })
  }, [])

  // ── PATCH J.1: LOAD YOUTUBE IFRAME PLAYER API (DEFERRED, ONCE) ──
  useEffect(() => {
    if (typeof window === 'undefined') return

    if (window.YT && window.YT.Player) {
      setIsYtApiLoaded(true)
      return
    }

    const prevReady = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady()
      setIsYtApiLoaded(true)
    }

    let script = document.getElementById('youtube-iframe-api') as HTMLScriptElement | null
    if (!script) {
      script = document.createElement('script')
      script.id = 'youtube-iframe-api'
      script.src = 'https://www.youtube.com/iframe_api'
      script.async = true
      script.onerror = () => {
        console.warn('[HeroCarousel] Failed to load YouTube IFrame API script, falling back to standard embed.')
        setUseFallbackEmbed(true)
      }
      document.body.appendChild(script)
    }

    // Safety timeout: if YouTube API fails to load in 5 seconds, fallback
    const fallbackTimer = setTimeout(() => {
      if (!window.YT || !window.YT.Player) {
        console.warn('[HeroCarousel] YouTube IFrame API load timeout (5s), activating fallback embed.')
        setUseFallbackEmbed(true)
      }
    }, 5000)

    return () => clearTimeout(fallbackTimer)
  }, [])

  // ── PATCH J.1 & J.2: INITIALIZE / DESTROY YOUTUBE PLAYER ON SLIDE 0 ──
  useEffect(() => {
    if (currentSlide !== 0) {
      if (playerRef.current) {
        try {
          playerRef.current.destroy()
        } catch {
          // ignore
        }
        playerRef.current = null
      }
      return
    }

    if (!isYtApiLoaded || useFallbackEmbed) return

    const initTimer = setTimeout(() => {
      const container = document.getElementById('hero-yt-player-container')
      if (!container || !window.YT || !window.YT.Player) return

      try {
        if (playerRef.current) {
          try { playerRef.current.destroy() } catch { /* ignore */ }
          playerRef.current = null
        }

        playerRef.current = new window.YT.Player('hero-yt-player-container', {
          videoId: '0c7_AwrUvZk',
          playerVars: {
            autoplay: 1,
            mute: 1,
            playsinline: 1,
            rel: 0,
            modestbranding: 0,
            controls: 1,
            enablejsapi: 1,
          },
          events: {
            onReady: (event: any) => {
              try {
                event.target.mute()
                event.target.playVideo()
              } catch (err) {
                console.warn('[HeroCarousel] Autoplay blocked by browser policy:', err)
              }
            },
            onStateChange: (event: any) => {
              // 0 === YT.PlayerState.ENDED
              if (event.data === 0) {
                advanceCarousel()
              }
            },
            onError: (err: any) => {
              console.warn('[HeroCarousel] YouTube Player error, activating fallback embed:', err)
              setUseFallbackEmbed(true)
            },
          },
        })
      } catch (err) {
        console.warn('[HeroCarousel] Exception creating YouTube Player:', err)
        setUseFallbackEmbed(true)
      }
    }, 60)

    return () => {
      clearTimeout(initTimer)
      if (playerRef.current) {
        try {
          playerRef.current.destroy()
        } catch {
          // ignore
        }
        playerRef.current = null
      }
    }
  }, [currentSlide, isYtApiLoaded, useFallbackEmbed, advanceCarousel])

  // ── MANUAL NAVIGATION VIA ARROWS ──
  const handlePrevSlide = () => {
    if (slideTimerRef.current) {
      clearTimeout(slideTimerRef.current)
      slideTimerRef.current = null
    }
    const prev = Math.max(0, currentSlide - 1)
    setCurrentSlide(prev)
    if (HERO_SLIDES[prev].type === 'image' && prev < HERO_SLIDES.length - 1) {
      slideTimerRef.current = setTimeout(() => advanceCarousel(), 5000)
    }
  }

  const handleNextSlide = () => {
    if (slideTimerRef.current) {
      clearTimeout(slideTimerRef.current)
      slideTimerRef.current = null
    }
    if (currentSlide >= HERO_SLIDES.length - 1) return
    const next = currentSlide + 1
    setCurrentSlide(next)
    if (HERO_SLIDES[next].type === 'image' && next < HERO_SLIDES.length - 1) {
      slideTimerRef.current = setTimeout(() => advanceCarousel(), 5000)
    }
  }

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      if (slideTimerRef.current) {
        clearTimeout(slideTimerRef.current)
        slideTimerRef.current = null
      }
      if (playerRef.current) {
        try {
          playerRef.current.destroy()
        } catch {
          // ignore
        }
        playerRef.current = null
      }
    }
  }, [])"""

# Replace with LF or CRLF
if old_carousel_logic in code:
    code = code.replace(old_carousel_logic, new_carousel_logic, 1)
    print("Replaced carousel logic with LF.")
else:
    old_crlf = old_carousel_logic.replace('\n', '\r\n')
    new_crlf = new_carousel_logic.replace('\n', '\r\n')
    if old_crlf in code:
        code = code.replace(old_crlf, new_crlf, 1)
        print("Replaced carousel logic with CRLF.")
    else:
        print("ERROR: old_carousel_logic chunk not found!")

# 3. Replace Slide 0 rendering
old_slide_markup = """                if (slide.type === 'video') {
                  return (
                    <div key="video-slide" className="w-full h-full bg-black">
                      <iframe
                        id="hero-youtube-intro"
                        src={slide.src}
                        title={isUrdu ? slide.titleUr : slide.titleEn}
                        loading="eager"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allow="autoplay; encrypted-media; picture-in-picture"
                        allowFullScreen
                        onLoad={(e) => {
                          // Ping YouTube player to start listening for state change messages
                          try {
                            const target = e.currentTarget
                            target.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), '*')
                          } catch {
                            // cross-origin guard
                          }
                        }}
                        className="w-full h-full border-0"
                      />
                    </div>
                  )
                }"""

new_slide_markup = """                if (slide.type === 'video') {
                  if (useFallbackEmbed || !isYtApiLoaded) {
                    return (
                      <div key="video-slide-fallback" className="w-full h-full bg-black relative">
                        <iframe
                          id="hero-youtube-intro"
                          src="https://www.youtube-nocookie.com/embed/0c7_AwrUvZk?rel=0&playsinline=1&controls=1&autoplay=1&mute=1&enablejsapi=1"
                          title={isUrdu ? slide.titleUr : slide.titleEn}
                          loading="eager"
                          referrerPolicy="strict-origin-when-cross-origin"
                          allow="autoplay; encrypted-media; picture-in-picture"
                          allowFullScreen
                          className="w-full h-full border-0"
                        />
                      </div>
                    )
                  }

                  return (
                    <div key="video-slide-api" className="w-full h-full bg-black relative">
                      <div id="hero-yt-player-container" className="w-full h-full" />
                    </div>
                  )
                }"""

if old_slide_markup in code:
    code = code.replace(old_slide_markup, new_slide_markup, 1)
    print("Replaced video slide markup with LF.")
else:
    old_slide_crlf = old_slide_markup.replace('\n', '\r\n')
    new_slide_crlf = new_slide_markup.replace('\n', '\r\n')
    if old_slide_crlf in code:
        code = code.replace(old_slide_crlf, new_slide_crlf, 1)
        print("Replaced video slide markup with CRLF.")
    else:
        print("ERROR: old_slide_markup chunk not found!")

with open('src/components/sections/HeroSection.tsx', 'w', encoding='utf-8') as f:
    f.write(code)

print("HeroSection.tsx successfully updated.")
