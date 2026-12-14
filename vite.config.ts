/// <reference types="vitest/config" />
import { defineConfig } from "vite";
export default defineConfig(({ command }) => ({
  base: "./",
  // docs/ keeps archived code from removed features; it is not part of the suite.
  test: { exclude: ["**/node_modules/**", "docs/**"] },
  plugins: [
    {
      name: "local-only-policy",
      transformIndexHtml() {
        return command === "build"
          ? [
              {
                tag: "meta",
                attrs: {
                  "http-equiv": "Content-Security-Policy",
                  content:
                    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; img-src 'self' blob: data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'",
                },
                injectTo: "head-prepend" as const,
              },
            ]
          : [];
      },
    },
  ],
}));
