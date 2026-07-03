/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'copa-navy': '#003366',
        'copa-blue': '#14506e',
        'copa-light': '#00509d',
        'copa-accent': '#ff7f0e',
        'copa-bg': 'rgb(244, 247, 249)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
