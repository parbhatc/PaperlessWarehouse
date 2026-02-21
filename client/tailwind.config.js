/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        industrial: {
          dark: '#1a1d21',
          panel: '#252a30',
          border: '#3d4450',
          muted: '#6b7280',
        },
        'safety-orange': '#ff6600',
      },
      fontFamily: {
        mono: ['ui-monospace', 'SFMono-Regular', 'Consolas', 'Monaco', 'monospace'],
      },
    },
  },
  plugins: [],
};
