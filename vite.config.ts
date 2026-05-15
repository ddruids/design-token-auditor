import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig(({ mode }) => {
  if (mode === "plugin") {
    return {
      build: {
        lib: {
          entry: path.resolve(__dirname, "src/plugin/code.ts"),
          formats: ["iife"],
          name: "TokenAuditor",
          fileName: () => "code.js",
        },
        outDir: "dist",
        emptyOutDir: false,
        sourcemap: false,
        target: "es2017",
        rollupOptions: {
          output: {
            extend: true,
          },
        },
      },
      resolve: {
        alias: {
          "@plugin": path.resolve(__dirname, "src/plugin"),
        },
      },
    };
  }

  return {
    plugins: [react(), tailwindcss(), viteSingleFile()],
    build: {
      outDir: "dist",
      emptyOutDir: false,
      rollupOptions: {
        input: path.resolve(__dirname, "index.html"),
        output: {
          entryFileNames: "ui.js",
        },
      },
    },
    resolve: {
      alias: {
        "@plugin": path.resolve(__dirname, "src/plugin"),
        "@ui": path.resolve(__dirname, "src/ui"),
      },
    },
  };
});
