/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        clinic: {
          ink: '#1f2937',
          mint: '#0f766e',
          blue: '#2563eb',
          rose: '#be123c',
          amber: '#b45309',
          line: '#d9e2ec',
          wash: '#f5f8fb'
        }
      },
      boxShadow: {
        panel: '0 1px 2px rgba(31, 41, 55, 0.08)'
      }
    }
  },
  plugins: [],
};
