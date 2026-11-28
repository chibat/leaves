import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

let commitHash = process.env.GIT_COMMIT_SHA ?? "";
if (!commitHash) {
  try {
    commitHash = execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim();
  } catch {
    commitHash = "unknown";
  }
}

export default defineConfig({
  publicDir: fileURLToPath(new URL("./static", import.meta.url)),
  resolve: {
    alias: {
      "~": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tanstackStart(),
    react(),
  ],
  define: {
    "import.meta.env.PUBLIC_COMMIT_HASH": JSON.stringify(
      process.env.GIT_COMMIT_SHA ?? commitHash,
    ),
    "import.meta.env.PUBLIC_BUILD_TIME": JSON.stringify(
      process.env.BUILD_TIME ?? new Date().toISOString(),
    ),
  },
});
