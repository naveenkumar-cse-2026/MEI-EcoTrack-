import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
      colors: {
        forest: {
          50: '#F2F7F4',
          100: '#E0ECE4',
          200: '#C2D9CA',
          300: '#98BEA7',
          400: '#689C7E',
          500: '#427D5C',
          600: '#2E6245',
          700: '#234D36',
          800: '#1B3D2B',
          900: '#153223',
        },
        emeraldAccent: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          subtle: '#F5F5F7',
          muted: '#F9FAFB',
        },
      },
      boxShadow: {
        soft: '0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px rgba(15, 23, 42, 0.04)',
        elevated: '0 2px 6px rgba(15, 23, 42, 0.05), 0 12px 32px rgba(15, 23, 42, 0.06)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
    },
  },
  plugins: [],
};

export default config;
