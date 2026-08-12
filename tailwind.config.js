/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff',
          100: '#d9e6ff',
          200: '#b3ccff',
          300: '#82abff',
          400: '#4f7fff',
          500: '#2856f5',
          600: '#1c3fcb',
          700: '#1830a1',
          800: '#172a80',
          900: '#16266a',
        },
      },
    },
  },
  plugins: [],
}
