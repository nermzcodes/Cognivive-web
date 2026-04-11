/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: "var(--color-primary)",
        primaryDark: "var(--color-primaryDark)",

        appBg: "var(--color-appBg)",
        card: "var(--color-card)",

        lavender: "var(--color-lavender)",
        lilac: "var(--color-lilac)",
        blush: "var(--color-blush)",

        ink: "var(--color-ink)",
        muted: "var(--color-muted)",
      },
    },
  },
  plugins: [],
};
