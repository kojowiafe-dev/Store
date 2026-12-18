import type { Config } from 'tailwindcss';

// Theme colors are CSS variables (see globals.css) holding bare "R G B"
// channels, so they flip in dark mode and still support opacity modifiers
// like `bg-surface/80`.
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  // Follow the operating system's light/dark setting.
  darkMode: 'media',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    // Content files can carry class names too (e.g. about-content.ts).
    './src/lib/**/*.{js,ts,jsx,tsx}',
  ],
  future: {
    // Touch screens leave :hover stuck after a tap; only apply hover styles
    // on devices that can actually hover.
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-sans)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
      },
      boxShadow: {
        '2xs': '0 1px 2px 0 rgb(20 20 19 / 0.03)',
        xs: '0 1px 2px 0 rgb(20 20 19 / 0.05)',
        card: '0 2px 12px -2px rgb(20 20 19 / 0.05), 0 1px 3px -1px rgb(20 20 19 / 0.04)',
        'card-hover': '0 18px 34px -12px rgb(20 20 19 / 0.14), 0 4px 12px -4px rgb(20 20 19 / 0.06)',
        glass: '0 12px 32px rgb(20 20 19 / 0.12)',
        float: '0 20px 44px -16px rgb(20 20 19 / 0.18)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96) translateY(6px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.45s cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in': 'fade-in 0.25s ease-out both',
        'scale-in': 'scale-in 0.25s cubic-bezier(0.16, 1, 0.3, 1) both',
        'float-slow': 'float-slow 6s ease-in-out infinite',
      },
      backdropBlur: {
        xs: '2px',
      },
      colors: {
        canvas: token('canvas'),
        surface: {
          DEFAULT: token('surface'),
          muted: token('surface-muted'),
          sunken: token('surface-sunken'),
          raised: token('surface-raised'),
        },
        line: {
          DEFAULT: token('line'),
          strong: token('line-strong'),
          heavy: token('line-heavy'),
        },
        'stone-border': token('line'),
        ink: {
          DEFAULT: token('ink'),
          hover: token('ink-hover'),
          muted: token('ink-muted'),
          subtle: token('ink-subtle'),
        },
        // Text that sits on an `bg-ink` (inverted) control.
        'on-ink': token('on-ink'),
        // Brand green for text, icons and outlines.
        accent: token('accent'),
        // The dot inside the Chat C logo (mint on light, warm white on dark).
        'brand-dot': token('brand-dot'),
        // Panels that stay dark in both themes (mobile nav, admin sidebar).
        night: token('night'),
        ug: {
          navy: '#001F3F',
          'navy-light': '#002E5D',
          'navy-dark': '#00142A',
          gold: '#D4AF37',
        },
        brand: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981', // Primary green
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
          950: '#022c22',
        },
        whatsapp: {
          light: '#25D366',
          DEFAULT: '#128C7E',
          dark: '#075E54',
        },
      },
    },
  },
  plugins: [],
};

export default config;

