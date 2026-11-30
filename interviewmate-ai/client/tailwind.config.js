/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        surface: {
          950: '#070B14',
          900: '#0D1322',
          850: '#121A2E',
          800: '#18223A',
          700: '#24304D',
        },
        brand: {
          50: '#EEF2FF',
          200: '#C7D2FE',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
        },
      },
      boxShadow: {
        glow: '0 0 30px -8px rgba(99, 102, 241, 0.35)',
        card: '0 10px 30px -12px rgba(2, 6, 23, 0.7)',
      },
    },
  },
  plugins: [],
};
