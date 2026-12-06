export default {
  future: {
    hoverOnlyWhenSupported: true,
  },
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/payload/**/*.{js,ts,jsx,tsx,mdx}',
    './src/styles/**/*.css',
  ],
  theme: {
    extend: {
      colors: {
        // Raazi design system palette — Spec 58
        brand: {
          red: {
            50:  '#FEF2F2',
            100: '#ffe1e1',
            200: '#ffc7c7',
            300: '#ffa0a0',
            400: '#ff6b6b',
            500: '#C8102E', // Raazi/Alkhidmat Red - Spec 58
            600: '#b70e28',
            700: '#C8102E', // PRIMARY
            800: '#9b0d23',
            900: '#7a0a1c',
            950: '#490505',
          },
          blue: {
            50:  '#F0F4F8',
            100: '#dbeafe',
            200: '#bfdbfe',
            300: '#93c5fd',
            400: '#3b82f6',
            500: '#0B4F9E', // Clinical Blue - Spec 58
            600: '#0B4F9E',
            700: '#083d7a',
            800: '#063060',
            900: '#052E5C', // Deep Blue - Spec 58
            950: '#031d3b',
          },
        },
        ink: 'rgb(var(--ink-rgb) / <alpha-value>)',
        paper: 'rgb(var(--paper-rgb) / <alpha-value>)',
        surface: 'rgb(var(--surface-rgb) / <alpha-value>)',
        mist: 'rgb(var(--mist-rgb) / <alpha-value>)',
        line: 'rgb(var(--line-rgb) / <alpha-value>)',
        // Neutral palette — warm greys for medical trust
        neutral: {
          0:   '#ffffff',
          50:  '#fafaf9',
          100: '#f5f5f4',
          200: '#e7e5e4',
          300: '#d6d3d1',
          400: '#a8a29e',
          500: '#78716c',
          600: '#57534e',
          700: '#44403c',
          800: '#292524',
          900: '#1c1917',
          950: '#0c0a09',
        },
        // Semantic
        emergency: '#C8102E',
        success: '#16a34a',
        warning: '#d97706',
        info: '#0B4F9E',
      },

      fontFamily: {
        // Unified English Typography: Exactly 1 font family (Inter) for all headings, body, cards, and UI
        sans:         ['"Inter"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        body:         ['"Inter"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        heading:      ['"Inter"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        serif:        ['"Inter"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        playfair:     ['"Inter"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        // Unified Urdu Typography: Exactly 1 font family (Noto Nastaliq Urdu) for all Urdu text and headings
        urdu:         ['"Noto Nastaliq Urdu"', 'serif'],
        'urdu-heading':['"Noto Nastaliq Urdu"', 'serif'],
        // Monospace for telemetry/serial numbers
        mono:         ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },

      fontSize: {
        'xs':    ['0.75rem',  { lineHeight: '1rem' }],
        'sm':    ['0.875rem', { lineHeight: '1.25rem' }],
        'base':  ['1rem',     { lineHeight: '1.625rem' }],
        'lg':    ['1.125rem', { lineHeight: '1.75rem' }],
        'xl':    ['1.25rem',  { lineHeight: '1.875rem' }],
        '2xl':   ['1.5rem',   { lineHeight: '2rem' }],
        '3xl':   ['1.875rem', { lineHeight: '2.25rem' }],
        '4xl':   ['2.25rem',  { lineHeight: '2.5rem' }],
        '5xl':   ['3rem',     { lineHeight: '1.15' }],
        '6xl':   ['3.75rem',  { lineHeight: '1.1' }],
        '7xl':   ['4.5rem',   { lineHeight: '1.05' }],
        '8xl':   ['6rem',     { lineHeight: '1' }],
        '9xl':   ['8rem',     { lineHeight: '1' }],
        // Urdu-specific (calibrated for Noto Nastaliq Urdu — avoids vertical overflow)
        'urdu-xs':   ['0.8125rem', { lineHeight: '1.6' }],
        'urdu-sm':   ['0.9375rem', { lineHeight: '1.75' }],
        'urdu-base': ['1.0625rem', { lineHeight: '1.9' }],
        'urdu-lg':   ['1.25rem',   { lineHeight: '1.85' }],
        'urdu-xl':   ['1.5rem',    { lineHeight: '1.8' }],
        'urdu-2xl':  ['1.75rem',   { lineHeight: '1.8' }],
        'urdu-3xl':  ['2.25rem',   { lineHeight: '1.75' }],
      },

      spacing: {
        '18':  '4.5rem',
        '22':  '5.5rem',
        '26':  '6.5rem',
        '30':  '7.5rem',
        '34':  '8.5rem',
        '38':  '9.5rem',
        '42':  '10.5rem',
        '46':  '11.5rem',
        '50':  '12.5rem',
        '54':  '13.5rem',
        '58':  '14.5rem',
        '62':  '15.5rem',
        '66':  '16.5rem',
        '70':  '17.5rem',
        '74':  '18.5rem',
        '78':  '19.5rem',
        '82':  '20.5rem',
        '86':  '21.5rem',
        '90':  '22.5rem',
        '94':  '23.5rem',
        '98':  '24.5rem',
        '100': '25rem',
        '120': '30rem',
        '140': '35rem',
        '160': '40rem',
      },

      maxWidth: {
        '8xl':  '88rem',
        '9xl':  '96rem',
        '10xl': '112rem',
      },

      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },

      animation: {
        'fade-in':      'fade-in 0.5s ease-out',
        'fade-up':      'fade-up 0.6s ease-out',
        'slide-in-ltr': 'slide-in-ltr 0.4s ease-out',
        'slide-in-rtl': 'slide-in-rtl 0.4s ease-out',
        'pulse-slow':   'pulse 3s ease-in-out infinite',
        'spin-slow':    'spin 8s linear infinite',
        'bounce-soft':  'bounce-soft 2s ease-in-out infinite',
      },

      keyframes: {
        'fade-in': {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-up': {
          '0%':   { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-ltr': {
          '0%':   { opacity: '0', transform: 'translateX(-16px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'slide-in-rtl': {
          '0%':   { opacity: '0', transform: 'translateX(16px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'bounce-soft': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-6px)' },
        },
      },

      boxShadow: {
        'card':      '0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.06)',
        'card-hover':'0 4px 8px rgba(0,0,0,0.08), 0 12px 32px rgba(0,0,0,0.12)',
        'elevated':  '0 4px 8px rgba(0,0,0,0.08), 0 12px 32px rgba(0,0,0,0.12)',
        'nav':       '0 1px 4px rgba(0,0,0,0.08), 0 2px 12px rgba(0,0,0,0.04)',
        'emergency': '0 0 0 3px rgba(220, 38, 38, 0.25)',
        'brand':     '0 4px 24px rgba(196, 20, 20, 0.20)',
        'blue':      '0 4px 24px rgba(30, 77, 183, 0.20)',
        'glow':      '0 0 40px rgba(196, 20, 20, 0.15)',
      },

      backgroundImage: {
        'gradient-radial':    'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':     'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'hero-mesh':          'radial-gradient(at 20% 50%, rgb(196 20 20 / 0.08) 0px, transparent 50%), radial-gradient(at 80% 20%, rgb(30 77 183 / 0.06) 0px, transparent 50%)',
        'card-subtle':        'linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(250,250,249,0.95) 100%)',
      },

      transitionTimingFunction: {
        'spring':       'cubic-bezier(0.34, 1.56, 0.64, 1)',
        'smooth':       'cubic-bezier(0.4, 0, 0.2, 1)',
        'ease-in-expo': 'cubic-bezier(0.95, 0.05, 0.795, 0.035)',
        'ease-out-expo':'cubic-bezier(0.19, 1, 0.22, 1)',
      },

      transitionDuration: {
        '400': '400ms',
        '600': '600ms',
        '800': '800ms',
      },

      screens: {
        'xs': '390px',
        'sm': '640px',
        'md': '768px',
        'lg': '1024px',
        'xl': '1280px',
        '2xl': '1536px',
        '3xl': '1920px',
      },

      zIndex: {
        '60': '60',
        '70': '70',
        '80': '80',
        '90': '90',
        '100': '100',
      },
    },
  },
  plugins: [
    require('tailwindcss/plugin')(function ({ addVariant }) {
      // Touch-scrub and press-to-hover emulation variants:
      // 1. Desktop devices with real pointer/mouse get native :hover via @media (hover: hover).
      // 2. Touchscreens without pointer get hover exclusively via [data-touch-hover="true"],
      //    guaranteeing that the moment the user lifts their finger, all hover states
      //    instantly transition back to base state with ZERO sticky delays.
      addVariant('hover', [
        '@media (hover: hover) { &:hover }',
        '&[data-touch-hover="true"]',
        '&.touch-hover',
      ])
      addVariant('group-hover', [
        '@media (hover: hover) { :merge(.group):hover & }',
        ':merge(.group)[data-touch-hover="true"] &',
        ':merge(.group).touch-hover &',
      ])
      addVariant('group-hover/btn', [
        '@media (hover: hover) { :merge(.group\\/btn):hover & }',
        ':merge(.group\\/btn)[data-touch-hover="true"] &',
        ':merge(.group\\/btn).touch-hover &',
      ])
      addVariant('peer-hover', [
        '@media (hover: hover) { :merge(.peer):hover ~ & }',
        ':merge(.peer)[data-touch-hover="true"] ~ &',
      ])
    }),
  ],
}
