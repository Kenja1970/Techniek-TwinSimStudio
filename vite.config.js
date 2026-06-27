import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  esbuild: {
    jsxInject: 'import React from "react"'
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("recharts") || id.includes("/d3-") || id.includes("victory-vendor")) {
            return "charts";
          }
          if (id.includes("react-dom") || id.includes("/react/") || id.includes("scheduler")) {
            return "react-vendor";
          }
          if (id.includes("@dnd-kit")) {
            return "dnd";
          }
          return "vendor";
        }
      }
    }
  }
});
