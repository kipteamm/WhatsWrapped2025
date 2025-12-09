import { readdirSync, readFileSync, writeFileSync } from "fs";
import { build } from "esbuild";
import { join } from "path";


const version = Date.now().toString();
const tsDir = "src/ts";
const cssDir = "src/css";


const tsFiles = readdirSync(tsDir)
    .filter(f => f.endsWith(".ts"))
    .map(f => join(tsDir, f));

const cssFiles = readdirSync(cssDir)
    .filter(f => f.endsWith(".css"))
    .map(f => join(cssDir, f));


await build({
    entryPoints: tsFiles,
    bundle: true,
    minify: true,
    outdir: "dist/ts",
    entryNames: `[name].${version}`,
    loader: { ".png": "file", ".svg": "file" },
    globalName: "w"
});
await build({
    entryPoints: cssFiles,
    bundle: true,
    minify: true,
    outdir: "dist/css",
    entryNames: `[name].${version}`,
    loader: { ".png": "file", ".svg": "file" },
    globalName: "w"
});


let html = readFileSync("src/index.html", "utf8");
html = html
    .replace(/\/dist\//g, "/") 
    .replace(/\.js"/g, `.${version}.js"`)
    .replace(/\.css"/g, `.${version}.css"`);

writeFileSync("dist/index.html", html);
