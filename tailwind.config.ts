import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: "#1B365D",
        royal: "#2563EB",
        teal: "#0F766E",
        surface: "#F8FAFC",
      },
    },
  },
  plugins: [],
};

export default config;
