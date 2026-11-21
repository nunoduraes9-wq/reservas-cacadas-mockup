/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // Barlow: a plain grotesque drawn after road and map signage. Reads well outdoors and on small
        // screens, and its figures are clear. The condensed cut carries titles, prices and dates.
        sans: ['Barlow', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
        display: ['"Barlow Condensed"', 'Barlow', 'system-ui', 'sans-serif'],
        // Booking codes and times: the same family with tabular figures, instead of a monospace.
        code: ['Barlow', 'system-ui', 'sans-serif'],
      },
      transitionTimingFunction: { out: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      colors: {
        // Loden: the deep, slightly blue green of classic hunting cloth. Primary colour.
        mato: { 50: '#f1f4f1', 100: '#e1e8e2', 200: '#c4d2c7', 300: '#97ad9c', 500: '#557261', 600: '#3e5a49', 700: '#2f4838', 800: '#24382c', 900: '#1a2920' },
        // Brass: buckles, cartridge heads, compass rims. Used only for small details.
        latao: { 100: '#f2ead8', 200: '#e4d3ad', 300: '#d2b77c', 500: '#a8823c', 600: '#8a6a2e', 700: '#6c5224' },
        terra: { 50: '#f8f4ee', 100: '#eee4d4', 200: '#dcc7a6', 300: '#c6a477', 500: '#9a7040', 600: '#7f5a33', 700: '#65472a', 800: '#4d3620' },
        // Warm paper neutrals instead of cold greys.
        stone: { 50: '#f6f3ec', 100: '#ede8dd', 200: '#ddd6c7', 300: '#c6bdab', 400: '#a1978a', 500: '#7a7166', 600: '#5c544a', 700: '#463f37', 800: '#2e2924', 900: '#1f1b16', 950: '#14110e' },
      },
    },
  },
  plugins: [],
};
