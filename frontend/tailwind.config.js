/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        espresso: {
          950: '#1D0F0A',
          900: '#2B1810',
          800: '#3D2419',
          700: '#543324',
          600: '#6D4533',
        },
        maroon: {
          700: '#58151D',
          600: '#6D1D26',
          500: '#842631',
        },
        cream: {
          50: '#FCF9F5',
          100: '#F7EFE5',
          200: '#EFE1D1',
          300: '#E2CCB5',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
