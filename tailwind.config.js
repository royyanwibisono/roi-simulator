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
        /* Surface & type tokens resolve to CSS variables so Light/Dark themes swap in one place. */
        paper: 'rgb(var(--c-paper) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        heading: 'rgb(var(--c-heading) / <alpha-value>)',
        line: {
          DEFAULT: 'rgb(var(--c-line) / <alpha-value>)',
          soft: 'rgb(var(--c-line-soft) / <alpha-value>)'
        },
        ink: {
          DEFAULT: 'rgb(var(--c-ink) / <alpha-value>)',
          soft: 'rgb(var(--c-ink-soft) / <alpha-value>)',
          muted: 'rgb(var(--c-ink-muted) / <alpha-value>)'
        },
        blue: {
          DEFAULT: 'rgb(var(--c-blue) / <alpha-value>)',
          600: 'rgb(var(--c-blue-600) / <alpha-value>)',
          100: 'rgb(var(--c-blue-100) / <alpha-value>)',
          50: 'rgb(var(--c-blue-50) / <alpha-value>)'
        },
        gold: {
          DEFAULT: 'rgb(var(--c-gold) / <alpha-value>)',
          600: 'rgb(var(--c-gold-600) / <alpha-value>)',
          100: 'rgb(var(--c-gold-100) / <alpha-value>)'
        },
        pos: {
          DEFAULT: 'rgb(var(--c-pos) / <alpha-value>)',
          100: 'rgb(var(--c-pos-100) / <alpha-value>)'
        },
        neg: {
          DEFAULT: 'rgb(var(--c-neg) / <alpha-value>)',
          100: 'rgb(var(--c-neg-100) / <alpha-value>)'
        },
        warn: {
          DEFAULT: 'rgb(var(--c-warn) / <alpha-value>)',
          100: 'rgb(var(--c-warn-100) / <alpha-value>)'
        },
        royal: {
          DEFAULT: 'rgb(var(--c-royal) / <alpha-value>)',
          100: 'rgb(var(--c-royal-100) / <alpha-value>)'
        },
        surf: {
          DEFAULT: 'rgb(var(--c-surf) / <alpha-value>)',
          100: 'rgb(var(--c-surf-100) / <alpha-value>)'
        },
        /* Control-room chrome stays deep navy in both themes. */
        navy: {
          950: '#070D18',
          900: '#0B1526',
          800: '#101E38',
          700: '#16294B',
          600: '#1E3560'
        }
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
