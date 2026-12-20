/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // We Connect Innovative Solutions logo palette
        brand: {
          50: '#e6f7fe',
          100: '#cceffc',
          200: '#99dff9',
          300: '#4fcdf5',
          400: '#00bcf0',
          500: '#0099e6',
          600: '#0050d0',
          700: '#0040c0',
          800: '#0030a0',
          900: '#002270',
        },
      },
    },
  },
  plugins: [],
}
