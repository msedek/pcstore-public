/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        'bg-primary': '#0A0A0A',
        'bg-secondary': '#161616',
        'bg-elevated': '#1E1E1E',
        'text-primary': '#F5F5F5',
        'text-secondary': '#525252',
        accent: '#06B6D4',
        'accent-hover': '#0891B2',
        success: '#22C55E',
        'warning-openbox': '#FF5722',
        'warning-refurb': '#FF9800',
        error: '#EF4444',
        border: '#262626',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      transitionTimingFunction: {
        'smooth': 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
      screens: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
      },
    },
  },
  plugins: [],
};
