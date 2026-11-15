/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
      },
      transitionTimingFunction: { out: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      colors: {
        mato: { 50: '#f2f6ef', 100: '#e0ead9', 200: '#c2d5b4', 300: '#9bba86', 500: '#5b8a47', 600: '#467036', 700: '#37582b', 800: '#2c4524', 900: '#1f3119' },
        terra: { 50: '#f8f4ee', 100: '#eee4d4', 200: '#dcc7a6', 300: '#c6a477', 500: '#9a7040', 600: '#7f5a33', 700: '#65472a', 800: '#4d3620' },
      },
    },
  },
  plugins: [],
};
