/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ecru: '#F6F0E4',
        olive: {
          DEFAULT: '#747D50',
          50: '#f4f5f0',
          100: '#e4e7d9',
          200: '#c9cfb5',
          300: '#a7b189',
          400: '#8a9463',
          500: '#747D50',
          600: '#5c6340',
          700: '#494f33',
          800: '#3b4029',
          900: '#323623',
        },
        terracotta: {
          DEFAULT: '#C17950',
          50: '#fdf6f1',
          100: '#faeadf',
          200: '#f4d2bc',
          300: '#ebb390',
          400: '#e08c62',
          500: '#C17950',
          600: '#b46238',
          700: '#964f2e',
          800: '#7a4029',
          900: '#633624',
        },
        citron: {
          DEFAULT: '#E8C449',
          50: '#fdfbec',
          100: '#faf4ca',
          200: '#f4e791',
          300: '#eed65a',
          400: '#E8C449',
          500: '#d9aa22',
          600: '#bb8818',
          700: '#966517',
          800: '#7c5119',
          900: '#6a441b',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Playfair Display', 'Georgia', 'serif'],
      },
      backgroundImage: {
        'gradient-dolce': 'linear-gradient(135deg, #F6F0E4 0%, #faf7f0 100%)',
      },
    },
  },
  plugins: [],
}
