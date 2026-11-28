import { build } from "esbuild";

await build({
  entryPoints: ["app/client.ts"],
  outfile: "static/remix-runtime.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  minify: true,
});
