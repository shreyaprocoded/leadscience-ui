import type { Config } from 'tailwindcss'

const v = (n: string) => 'rgb(var(--' + n + ') / <alpha-value>)'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: v('bg'), surface: v('surface'), 'surface-2': v('surface-2'), border: v('border'),
        fg: v('fg'), muted: v('muted'), primary: v('primary'), 'primary-hover': v('primary-hover'),
        'primary-fg': v('primary-fg'), 'nav-active': v('nav-active-bg'),
        'danger-bg': v('danger-bg'), 'danger-fg': v('danger-fg'), 'alert-bg': v('alert-bg'), 'alert-fg': v('alert-fg'),
        'ok-bg': v('ok-bg'), 'ok-fg': v('ok-fg'), 'success-bg': v('success-bg'), 'success-fg': v('success-fg'),
        'warn-bg': v('warn-bg'), 'warn-fg': v('warn-fg'), 'brand-blue': v('brand-blue'), 'brand-orange': v('brand-orange'),
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      fontSize: {
        '2xs': ['11px', '16px'], xs: ['12px', '16px'], sm: ['13px', '20px'], base: ['14px', '20px'],
        lg: ['20px', '28px'], stat: ['24px', '28px'],
      },
      borderRadius: { card: '8px', ctl: '6px', pill: '4px' },
      boxShadow: { menu: '0 4px 16px rgba(0,0,0,.08)' },
    },
  },
  plugins: [],
} satisfies Config
