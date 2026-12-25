/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F5F1EB',
        surface: '#EAE4DB',
        accent: '#B76E4C',
        'accent-hover': '#9E5A3B',
        ink: '#1C1C1C',
        muted: '#6B6B6B',
        borderline: '#D8CFC2',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
