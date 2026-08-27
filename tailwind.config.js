/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        swash: ['"Alex Brush"', 'cursive'],
      },
      colors: {
        rm: {
          cream: "#FAF3E9",
          white: "#FEF9F2",
          beige: "#EFDDC5",
          sand: "#F6E6D0",

          gold: "#C99A3D",
          "gold-light": "#DEBE94",

          brown: "#6B5540",
          charcoal: "#2C241B",
          terracotta: "#A4785A",

          border: "#E5D5C1",
        },
      },
    },
  },
  plugins: [],
}