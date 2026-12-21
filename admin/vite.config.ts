import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174, // the public site uses 5173
    proxy: {
      "/api": "http://localhost:4000",
    },
  },
});
