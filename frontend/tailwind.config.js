/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f0f4ff',
          100: '#e0eaff',
          200: '#c7d7fe',
          300: '#a5b9fd',
          400: '#8193fa',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
        },
        accent: {
          cyan:   '#06b6d4',
          violet: '#8b5cf6',
          fuchsia:'#d946ef',
          amber:  '#f59e0b',
          emerald:'#10b981',
          rose:   '#f43f5e',
        },
        glass: {
          DEFAULT: 'rgba(255,255,255,0.05)',
          border:  'rgba(255,255,255,0.10)',
          hover:   'rgba(255,255,255,0.08)',
        },
      },
      backgroundImage: {
        'hero-gradient':   'radial-gradient(ellipse at 60% 0%, #4f46e5 0%, transparent 60%), radial-gradient(ellipse at 0% 80%, #06b6d4 0%, transparent 50%)',
        'card-gradient':   'linear-gradient(135deg, rgba(99,102,241,0.15) 0%, rgba(6,182,212,0.05) 100%)',
        'sidebar-gradient':'linear-gradient(180deg, #0f0f1a 0%, #0a0a14 100%)',
      },
      boxShadow: {
        'glass':       '0 8px 32px 0 rgba(31,38,135,0.37)',
        'glass-hover': '0 8px 32px 0 rgba(99,102,241,0.3)',
        'neon':        '0 0 20px rgba(99,102,241,0.5)',
        'neon-cyan':   '0 0 20px rgba(6,182,212,0.5)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'float':      'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shimmer':    'shimmer 2s linear infinite',
        'gradient':   'gradient 8s ease infinite',
        'slide-up':   'slideUp 0.5s ease-out',
        'slide-in':   'slideIn 0.3s ease-out',
        'fade-in':    'fadeIn 0.4s ease-out',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-20px)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition:  '200% 0' },
        },
        gradient: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%':      { backgroundPosition: '100% 50%' },
        },
        slideUp: {
          '0%':   { opacity: 0, transform: 'translateY(20px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        slideIn: {
          '0%':   { opacity: 0, transform: 'translateX(-20px)' },
          '100%': { opacity: 1, transform: 'translateX(0)' },
        },
        fadeIn: {
          '0%':   { opacity: 0 },
          '100%': { opacity: 1 },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
