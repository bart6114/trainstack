/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [],
  theme: {
    extend: {
      colors: {
        // TrainStack brand colors
        primary: {
          50: "#f0f9ff",
          100: "#e0f2fe",
          200: "#bae6fd",
          300: "#7dd3fc",
          400: "#38bdf8",
          500: "#0ea5e9",
          600: "#0284c7",
          700: "#0369a1",
          800: "#075985",
          900: "#0c4a6e",
          950: "#082f49",
        },
        // Zone colors for charts
        zone: {
          1: "#CCCCCC", // Recovery
          2: "#00BFFF", // Endurance
          3: "#32CD32", // Tempo
          4: "#FFD700", // Threshold
          5: "#FF8C00", // VO2max
          6: "#FF4500", // Anaerobic
          7: "#8B0000", // Neuromuscular
        },
      },
    },
  },
  plugins: [],
};
