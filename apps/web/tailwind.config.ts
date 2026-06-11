import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        discord: {
          dark: "#1e1f22",
          darker: "#111214",
          sidebar: "#2b2d31",
          channel: "#313338",
          hover: "#35373c",
          text: "#dbdee1",
          muted: "#949ba4",
          accent: "#5865f2",
          "accent-hover": "#4752c4",
          online: "#23a559",
          idle: "#f0b232",
          dnd: "#f23f43",
        },
      },
    },
  },
  plugins: [],
};

export default config;
