/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#FF4D00',
        secondary: '#1A1A2E',
        accent: '#FFD700',
        surface: '#F8F7F4',
        'text-primary': '#1A1A2E',
        'text-muted': '#6B7280',
        success: '#10B981',
        error: '#EF4444'
      },
      fontFamily: {
        display: ['Syne', 'sans-serif'],
        body: ['DM Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace']
      },
      borderRadius: {
        card: '16px'
      },
      boxShadow: {
        card: '0 2px 12px rgba(0,0,0,0.08)',
        'card-hover': '0 4px 24px rgba(0,0,0,0.14)'
      }
    }
  },
  plugins: []
};
