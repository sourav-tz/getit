/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#fbf3ed',
          100: '#f3ddca',
          200: '#e4b896',
          300: '#cf8d5c',
          400: '#b86a35',
          500: '#8b4513',  // saddle brown
          600: '#6b340f',
          700: '#50270b',
          800: '#381b07',
          900: '#231104',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
