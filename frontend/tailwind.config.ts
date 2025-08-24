import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // System theme colors
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        border: 'hsl(var(--border))',
        // Reader-specific themes
        reader: {
          light: {
            bg: '#ffffff',
            text: '#1a1a1a',
          },
          dark: {
            bg: '#1a1a1a',
            text: '#e5e5e5',
          },
          sepia: {
            bg: '#f4f1ea',
            text: '#5c4b37',
          },
          night: {
            bg: '#0f0f0f',
            text: '#cccccc',
          },
        },
      },
    },
  },
  plugins: [],
}
export default config