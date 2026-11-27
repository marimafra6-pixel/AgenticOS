import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ mode }) => {
  const demo = mode === "demo";
  return {
    root,
    plugins: [react()],
    build: demo
      ? {
          // Link de demonstração: um único JS e um único CSS, imagens embutidas.
          outDir: "dist-demo",
          emptyOutDir: true,
          cssCodeSplit: false,
          assetsInlineLimit: 10_000_000,
          rollupOptions: { output: { inlineDynamicImports: true } },
        }
      : { outDir: "dist", emptyOutDir: true },
    server: {
      port: 5173,
      proxy: {
        "/api": "http://localhost:4340",
        "/arquivos": "http://localhost:4340",
      },
    },
  };
});
