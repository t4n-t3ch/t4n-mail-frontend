/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        t4n: {
          bg:        '#1a1a1a',
          surface:   '#212121',
          sidebar:   '#181818',
          card:      '#272727',
          border:    '#333333',
          muted:     '#3a3a3a',
          orange:    '#F97316',
          'orange-hover': '#EA6C0A',
          'orange-dim':   '#F9731620',
          text:      '#FFFFFF',
          secondary: '#A0A0A0',
          tertiary:  '#666666',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
