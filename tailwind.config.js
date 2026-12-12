/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['Fredoka', 'sans-serif'],
        sans: ['Nunito', 'sans-serif'],
        mono: ['Roboto Mono', 'monospace'],
      },
      colors: {
        primary: '#EF4444',
        secondary: '#3B82F6',
        tertiary: '#FACC15',
        success: '#22C55E',
        warning: '#F59E0B',
        surface: {
          base: '#FFFFFF',
          raised: '#F9FAFB',
          highlight: '#FEF3C7',
        },
        night: {
          base: '#18181B',
          raised: '#27272A',
          border: '#3F3F46',
          highlight: '#3F361C',
        },
      },
      borderRadius: {
        sm: '12px',
        md: '20px',
        lg: '28px',
      },
      boxShadow: {
        playful: '0 6px 0 0 #D1D5DB',
        'playful-dark': '0 6px 0 0 #09090B',
        'playful-red': '0 6px 0 0 #B91C1C',
        'playful-blue': '0 6px 0 0 #1D4ED8',
        'playful-yellow': '0 6px 0 0 #CA8A04',
        'playful-green': '0 6px 0 0 #15803D',
        focus: '0 0 0 4px rgba(59, 130, 246, 0.35)',
      },
    },
  },
  plugins: [],
};
