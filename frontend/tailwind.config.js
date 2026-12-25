/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          purple: '#8B5CF6',
          purpleDark: '#7C3AED',
          purpleLight: '#EDE9FE',
          pink: '#F9A8D4',
          pinkLight: '#FCE7F3',
          yellow: '#FDE68A',
          yellowLight: '#FEF3C7',
          bg: '#FFFCF7',
          navy: '#25233A',
        },
      },
      fontFamily: {
        display: ['"Fredoka"', '"Plus Jakarta Sans"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px rgba(139, 92, 246, 0.08)',
        card: '0 4px 20px rgba(37, 35, 58, 0.06)',
      },
    },
  },
  plugins: [],
};
