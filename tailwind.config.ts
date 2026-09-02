import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        sand: {
          50: "#FAF8F5",
          100: "#F5EFEB",
          200: "#ECE2D7",
          300: "#DDD0C0",
          400: "#C5B29B",
          500: "#A89279",
        },
        oasis: {
          50: "#F2F7F4",
          100: "#E2EEE7",
          200: "#C4DDD0",
          300: "#99C2AC",
          400: "#6AA082",
          500: "#478263",
          600: "#2D5A43",
          700: "#234634",
          800: "#1B3527",
          900: "#13261C",
          950: "#0B1610",
        },
        terracotta: {
          500: "#C2410C",
          600: "#9A3412",
          700: "#7C2D12",
        },
        warmstone: {
          50: "#FDFCFB",
          100: "#F7F5F2",
          200: "#ECE8E1",
          300: "#DCD5CA",
          400: "#B8ADA0",
          500: "#8C7F72",
          600: "#5C5248",
          700: "#3D3630",
          800: "#26211D",
          850: "#1E1A17",
          900: "#161311",
          950: "#0E0C0A",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        serif: ["Georgia", "Cambria", "Times New Roman", "serif"],
      },
    },
  },
  plugins: [],
};
export default config;
