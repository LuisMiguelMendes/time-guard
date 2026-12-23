import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#0b0a0f',
          900: '#08070b',
          800: '#0f0d14',
          700: '#16131d',
          600: '#201b2a',
          500: '#2c2638',
        },
        parchment: { DEFAULT: '#eadfc4', dim: '#b9a97f', deep: '#8a7a55' },
        gold: { DEFAULT: '#d4a24c', light: '#f2c879', dark: '#8c6a2a' },
        ember: '#c0561f',
        moss: '#2f4a3a',
        rune: '#6fd3d9',
        wax: { DEFAULT: '#8c2229', dark: '#4f0f14' },
      },
      fontFamily: {
        display: ['Cinzel', 'serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      keyframes: {
        floaty: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        flicker: {
          '0%,100%': { opacity: '1' },
          '45%': { opacity: '.82' },
          '55%': { opacity: '.95' },
          '70%': { opacity: '.78' },
        },
        spinSlow: { to: { transform: 'rotate(360deg)' } },
        spinSlowRev: { to: { transform: 'rotate(-360deg)' } },
        sandFall: { to: { strokeDashoffset: '-24' } },
        pulseGlow: {
          '0%,100%': { boxShadow: '0 0 0 0 rgba(242,200,121,.0), 0 0 30px 2px rgba(242,200,121,.25)' },
          '50%': { boxShadow: '0 0 0 6px rgba(242,200,121,.06), 0 0 60px 8px rgba(242,200,121,.45)' },
        },
        grainShift: {
          '0%,100%': { transform: 'translate(0,0)' },
          '20%': { transform: 'translate(-3%,2%)' },
          '40%': { transform: 'translate(2%,-3%)' },
          '60%': { transform: 'translate(-2%,-1%)' },
          '80%': { transform: 'translate(3%,3%)' },
        },
      },
      animation: {
        floaty: 'floaty 6s ease-in-out infinite',
        shimmer: 'shimmer 6s linear infinite',
        flicker: 'flicker 4s ease-in-out infinite',
        'spin-slow': 'spinSlow 90s linear infinite',
        'spin-slow-rev': 'spinSlowRev 140s linear infinite',
        'sand-fall': 'sandFall 1.1s linear infinite',
        'pulse-glow': 'pulseGlow 3.2s ease-in-out infinite',
        grain: 'grainShift 1.2s steps(6) infinite',
      },
    },
  },
  plugins: [],
} satisfies Config
