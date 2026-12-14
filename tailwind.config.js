/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      borderWidth: {
        '3': '3px',
      },
      colors: {
        navy: {
          950: '#070D18',
          900: '#0B1526',
          800: '#101E38',
          700: '#16294B',
          600: '#1E3560',
        },
        blue: {
          DEFAULT: '#2E6BE6',
          600: '#2456C4',
          100: '#E3ECFB',
          50: '#F0F5FE',
        },
        gold: {
          DEFAULT: '#C9A227',
          600: '#A8871D',
          100: '#F7EFD8',
        },
      },
      fontFamily: {
        sans: ['Segoe UI', 'system-ui', '-apple-system', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
}