import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base "./" permite hospedar a pasta dist em qualquer caminho (raiz ou subpasta)
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
});
