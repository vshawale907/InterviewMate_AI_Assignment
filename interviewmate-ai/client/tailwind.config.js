/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['DM Serif Display', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        cream: '#F5F0E7',
        ivory: '#FFFCF7',
        oat: '#EDE6DB',
        ink: {
          DEFAULT: '#282722',
          secondary: '#77736B',
          muted: '#99948B',
        },
        terracotta: {
          DEFAULT: '#C66C48',
          hover: '#B65D3C',
          soft: '#F2DFD4',
        },
        sage: {
          DEFAULT: '#788269',
          soft: '#DCE2D6',
          deep: '#57604B',
        },
        gold: {
          DEFAULT: '#E6C982',
          soft: '#F7EED6',
          deep: '#8B6B22',
        },
        rose: {
          DEFAULT: '#D9B9AA',
          soft: '#F4E8E2',
          deep: '#8B5944',
        },
        sand: {
          DEFAULT: '#E5DED3',
          strong: '#D4C9BA',
        },
        status: {
          success: '#788269',
          warning: '#C39443',
          error: '#C85C50',
        },
      },
      boxShadow: {
        card: '0 4px 20px rgba(60, 44, 30, 0.045)',
        lift: '0 8px 26px rgba(60, 44, 30, 0.08)',
        modal: '0 20px 50px rgba(40, 39, 34, 0.14)',
      },
    },
  },
  plugins: [],
};
