/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Vazirmatn', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        navy: {
          950: '#0A0E1A',
          900: '#131A2C',
          800: '#1A233A',
          table: '#122142',
        },
        gold: {
          light: '#F6CF5D',
          DEFAULT: '#EAB308',
          dark: '#D9A226',
          border: '#D9B44A',
        },
        velvet: {
          DEFAULT: '#0E4434',
          dark: '#06241B',
        },
        rarity: {
          common: '#64748B',
          special: '#10B981',
          rare: '#3B82F6',
          epic: '#8B5CF6',
          legendary: '#EAB308',
        },
      },
      boxShadow: {
        gold: '0 6px 20px -4px rgba(246, 207, 93, 0.38)',
        card: '0 8px 24px -8px rgba(0, 0, 0, 0.55)',
      },
    },
  },
  plugins: [],
};
