/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        mono: ["'JetBrains Mono'", "Consolas", "monospace"],
        sans: ["'DM Sans'", "system-ui", "sans-serif"],
      },
      colors: {
        terminal: {
          bg: "#0d1117",
          surface: "#161b22",
          border: "#21262d",
          text: "#e6edf3",
          muted: "#7d8590",
          green: "#3fb950",
          yellow: "#d29922",
          red: "#f85149",
          blue: "#58a6ff",
          purple: "#bc8cff",
          cyan: "#39d353",
        },
      },
    },
  },
  plugins: [],
};
