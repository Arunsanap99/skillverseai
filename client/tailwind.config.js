import tailwindcssAnimate from 'tailwindcss-animate';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        border: 'var(--border)',
        input: 'var(--input)',
        ring: 'var(--ring)',
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--primary-foreground)',
        },
        secondary: {
          DEFAULT: 'var(--secondary)',
          foreground: 'var(--secondary-foreground)',
        },
        destructive: {
          DEFAULT: 'var(--destructive)',
        },
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-foreground)',
        },
        popover: {
          DEFAULT: 'var(--popover)',
          foreground: 'var(--popover-foreground)',
        },
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)',
        },
        app: {
          bg: 'var(--app-bg)',
          card: 'var(--card-bg)',
          sidebar: 'var(--sidebar-bg)',
          navbar: 'var(--navbar-bg)',
          border: 'var(--border-color)',
          text: 'var(--text-primary)',
          muted: 'var(--text-secondary)',
          hover: 'var(--hover-bg)',
          input: 'var(--input-bg)',
        },
        purple: {
          primary: 'var(--primary-purple)',
          secondary: 'var(--secondary-purple)',
        },
        navy: {
          bg: '#0B1222',
          nav: '#101628',
          card: '#161E32',
          surface: '#1B243C',
          hover: '#23314D',
          border: '#34435E',
          primary: '#536DFE',
          accent: '#748BFF',
          text: '#F4F6FC',
          muted: '#B4BFD6',
        },
      },
      fontFamily: {
        sans: ['Geist Variable', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
