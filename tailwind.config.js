/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        border: 'var(--vs-border, #d8d2c7)',
        input: 'var(--vs-border, #d8d2c7)',
        ring: 'var(--vs-primary, #115e59)',
        background: 'var(--vs-bg, #f4f1ec)',
        foreground: 'var(--vs-ink, #1c1917)',
        secondary: { DEFAULT: 'rgba(140, 134, 125, 0.14)', foreground: 'inherit' },
        muted: { DEFAULT: 'rgba(140, 134, 125, 0.12)', foreground: '#57534e' },
        destructive: { DEFAULT: '#b91c1c', foreground: '#ffffff' }
      }
    }
  },
  plugins: []
};
