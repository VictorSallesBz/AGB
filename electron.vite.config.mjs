import { resolve } from "path"
import path from "path"
import { defineConfig, externalizeDepsPlugin } from "electron-vite"
import react from "@vitejs/plugin-react"

// Only in the built app: the dev server depends on inline scripts and a websocket.
const contentSecurityPolicy = () => ({
  name: "agb-content-security-policy",
  apply: "build",
  transformIndexHtml: () => [
    {
      tag: "meta",
      attrs: {
        "http-equiv": "Content-Security-Policy",
        content: [
          "default-src 'self'",
          "script-src 'self'",
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data:",
          "font-src 'self' data:",
          "connect-src 'self'",
          "object-src 'none'",
          "base-uri 'none'",
          "form-action 'none'",
        ].join("; "),
      },
      injectTo: "head-prepend",
    },
  ],
})

export default defineConfig({
  main: {
    build: { rollupOptions: { external: ["original-fs"] } },
    plugins: [externalizeDepsPlugin()],
    resolve: {
      alias: {
        "@main": resolve("src/main/"),
      },
    },
  },
  preload: {},
  renderer: {
    resolve: {
      alias: {
        "@renderer": resolve("src/renderer/src"),
        "@": path.resolve(__dirname, "src/renderer/src"),
        "@main": resolve("src/main/"),
      },
    },
    plugins: [react(), contentSecurityPolicy()],
  },
})
