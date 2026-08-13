/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        darkBg: '#090D16',      // Deep dark blue background
        glassBg: 'rgba(15, 23, 42, 0.65)', // Slate 900 Glass
        glassBorder: 'rgba(255, 255, 255, 0.08)',
        glowPurple: '#A855F7',
        glowCyan: '#06B6D4',
        accentPink: '#EC4899',
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
