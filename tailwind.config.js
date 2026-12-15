/**
 * Design tokens for the TOHO GPS console.
 *
 * Palette rationale: this is a control-room / ledger interface for fleet
 * telemetry and unit economics. Deep navy reads as the control room, gold as
 * the asset value being managed, blue as live data. Semantic colours stay
 * desaturated so chips never shout over the numbers they qualify.
 *
 * @type {import('tailwindcss').Config}
 */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070D18',
          900: '#0B1526',
          800: '#101E38',
          700: '#16294B',
          600: '#1E3560'
        },
        blue: {
          DEFAULT: '#2E6BE6',
          600: '#2456C4',
          100: '#E3ECFB',
          50: '#F0F5FE'
        },
        gold: {
          DEFAULT: '#C9A227',
          600: '#A8871D',
          100: '#F7EFD8'
        },
        paper: '#F1F4F9',
        line: {
          DEFAULT: '#DCE3EE',
          soft: '#E8EDF5'
        },
        ink: {
          DEFAULT: '#152238',
          soft: '#44536B',
          muted: '#6E7D95'
        },
        pos: { DEFAULT: '#188A5E', 100: '#E1F3EB' },
        neg: { DEFAULT: '#C4423F', 100: '#FBE9E8' },
        warn: { DEFAULT: '#B96E14', 100: '#FBF0DF' },
        royal: { DEFAULT: '#6E4FA3', 100: '#F0EAF9' },
        surf: { DEFAULT: '#0E8F9C', 100: '#E2F4F6' }
      },
      fontFamily: {
        sans: [
          'Segoe UI Variable Text',
          'Segoe UI',
          'system-ui',
          '-apple-system',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif'
        ],
        display: [
          'Segoe UI Variable Display',
          'Segoe UI',
          'system-ui',
          '-apple-system',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif'
        ],
        num: ['Cascadia Mono', 'Consolas', 'SFMono-Regular', 'Menlo', 'monospace']
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1.45' }]
      },
      borderRadius: {
        card: '10px'
      },
      boxShadow: {
        rail: '0 1px 2px rgba(16,30,56,.05), 0 4px 16px rgba(16,30,56,.07)',
        pop: '0 10px 30px rgba(7,13,24,.35)'
      },
      spacing: {
        rail: '268px'
      },
      maxWidth: {
        content: '1320px'
      },
      transitionDuration: {
        switch: '160ms'
      }
    }
  },
  plugins: []
};
