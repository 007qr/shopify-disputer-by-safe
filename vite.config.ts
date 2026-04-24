import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
    host: true,
    hmr: {
      overlay: false,
    },
    headers: {
      "Content-Security-Policy":
        "frame-ancestors https://*.myshopify.com https://admin.shopify.com;",
    },
    allowedHosts: true,
  },
  build: {
    outDir: "dist",
    sourcemap: process.env.NODE_ENV === "development",
  },
});