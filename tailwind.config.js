/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: 'var(--color-cream)',
        'poster-red': 'var(--color-poster-red)',
        maroon: 'var(--color-maroon)',
        'off-white': 'var(--color-off-white)',
        'success-green': 'var(--color-success-green)',
        'error-red': 'var(--color-error-red)',
      },
      fontFamily: {
        display: ['"Bebas Neue"', '"Anton"', 'Impact', 'sans-serif'],
        sans: ['"Poppins"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        poster: '4px 4px 0px #4A0D0D',
        'poster-lg': '6px 6px 0px #4A0D0D',
        'poster-sm': '2px 2px 0px #4A0D0D',
      },
    },
  },
  plugins: [],
};
