import tailwind from "@tailwindcss/vite";
import { defineConfig } from "vite";
const host = process.env.API_HOST || "127.0.0.1";
export default defineConfig({
  plugins: [tailwind()],
  server: {
    proxy: {
      "/api": "http://" + host + ":8000",
      "/ws": { target: "ws://" + host + ":8000", ws: true },
    },
  },
});
