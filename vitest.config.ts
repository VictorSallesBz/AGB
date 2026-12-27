import { defineConfig } from "vitest/config"
import path from "path"

export default defineConfig({
  resolve: {
    alias: {
      // Exists only inside Electron.
      "original-fs": "fs",
      "@main": path.resolve(__dirname, "src/main"),
      "@": path.resolve(__dirname, "src/renderer/src"),
    },
  },
  test: {
    globals: true,
    environment: "node",
  },
})
