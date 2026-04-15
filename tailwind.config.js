/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Background colors
        'bg-base': '#0F1117',
        'bg-surface': '#181C26',
        'bg-elevated': '#1E2333',
        'bg-hover': '#242840',

        // Border colors
        'border-subtle': '#2A2F42',
        'border-soft': '#222638',

        // Text colors
        'text-primary': '#E8EAF2',
        'text-secondary': '#7B82A0',
        'text-muted': '#4E5470',

        // Brand colors
        'teal': '#1FB8A0',
        'teal-hover': '#18A08A',
        'teal-dim': '#0E3530',
        'green': '#5DBE6E',
        'green-dim': '#0E2E14',
        'amber': '#E09B2B',
        'amber-dim': '#3A2A0A',
        'red': '#E05050',
        'red-dim': '#3A1010',
        'gold': '#F5C842',
        'gold-dim': '#1E1800',
      },
      fontFamily: {
        sans: ['system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
