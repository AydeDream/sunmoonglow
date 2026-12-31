import esbuild from "esbuild";
import esbuildSvelte from "esbuild-svelte";
import sveltePreprocess from "svelte-preprocess";
import builtins from "builtin-modules";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const production = process.argv[2] === "production";
const enableMobile = process.env.ENABLE_MOBILE !== "false" && process.env.ENABLE_MOBILE !== "0";
const enableAttendance = true;
const enableNotesLibrary = true;

function assembleStyles(minifyOutput) {
  const parts = [
    "styles/shared.css",
    "styles/workbench.css",
    "styles/wb-home-overrides.css",
    "styles/zhiku.css",
    ...(enableMobile ? ["styles/tablet.css", "styles/mobile.css"] : []),
    "styles/components.css",
  ];
  const combined = parts
    .filter((p) => existsSync(p))
    .map((p) => readFileSync(p, "utf8"))
    .join("\n\n");
  const outCss = minifyOutput
    ? esbuild.transformSync(combined, {
        loader: "css",
        minifySyntax: true,
        minifyIdentifiers: true,
        minifyWhitespace: false,
      }).code
    : combined;
  writeFileSync("styles.css", outCss);
}

const releaseSyncPlugin = {
  name: "community-release-sync",
  setup(build) {
    build.onEnd((result) => {
      if (result.errors.length !== 0) return;
      assembleStyles(production);
      if (production) {
        const releaseDir = resolve("release-assets");
        mkdirSync(releaseDir, { recursive: true });
        for (const f of ["main.js", "manifest.json", "styles.css"]) {
          if (existsSync(f)) copyFileSync(f, resolve(releaseDir, f));
        }
        console.log("[community-build] 完成 → main.js, styles.css, release-assets/");
      } else {
        console.log("[dev-build] 完成 → main.js, styles.css");
      }
    });
  },
};

const manifestVersion = JSON.parse(readFileSync("manifest.json", "utf8")).version;

const context = await esbuild.context({
  entryPoints: ["src/main.ts"],
  bundle: true,
  loader: { ".md": "text", ".webp": "dataurl" },
  external: [
    "obsidian",
    "electron",
    "@codemirror/*",
    "@lezer/*",
    "node:*",
    ...builtins,
    "canvas",
  ],
  format: "cjs",
  target: "es2018",
  logLevel: "info",
  sourcemap: production ? false : "inline",
  treeShaking: true,
  legalComments: production ? "none" : "inline",
  drop: production ? ["debugger"] : [],
  outfile: "main.js",
  charset: "utf8",
  minify: production,
  define: {
    __EDITION__: JSON.stringify("community"),
    __PLUGIN_VERSION__: JSON.stringify(manifestVersion),
    __FEATURE_MOBILE__: JSON.stringify(enableMobile),
    __FEATURE_ATTENDANCE__: JSON.stringify(enableAttendance),
    __FEATURE_NOTES_LIBRARY__: JSON.stringify(enableNotesLibrary),
  },
  plugins: [
    esbuildSvelte({
      compilerOptions: { css: "injected" },
      preprocess: sveltePreprocess(),
    }),
    releaseSyncPlugin,
  ],
});

if (production) {
  await context.rebuild();
  await context.dispose();
} else {
  await context.watch();
}
