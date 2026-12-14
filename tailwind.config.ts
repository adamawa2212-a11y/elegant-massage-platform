import type { Config } from 'tailwindcss';

/**
 * Theme 3 — Midnight Sapphire & Soft Rose Gold.
 * All values resolve to CSS custom properties in src/app/globals.css so the
 * palette has exactly one source of truth and components never repeat hex.
 */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--color-canvas)',
        surface: 'var(--color-surface)',
        sapphire: 'var(--color-sapphire)',
        slate: 'var(--color-slate)',
        muted: 'var(--color-muted)',
        rose: {
          DEFAULT: 'var(--color-rose-gold)',
          deep: 'var(--color-rose-gold-deep)',
          wash: 'var(--color-rose-wash)',
        },
        hairline: 'var(--color-border)',
      },
      fontFamily: {
        display: ['var(--font-display)'],
        sans: ['var(--font-ui)'],
      },
      borderRadius: {
        card: 'var(--radius-card)',
        input: 'var(--radius-input)',
        button: 'var(--radius-button)',
        pill: 'var(--radius-pill)',
      },
      boxShadow: {
        elevated: 'var(--shadow-elevated)',
        modal: 'var(--shadow-modal)',
      },
    },
  },
  plugins: [],
};

export default config;
