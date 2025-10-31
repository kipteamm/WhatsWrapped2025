import { build } from "esbuild";
import { readdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";


const version = Date.now().toString();
const jsDir = "src/js";
const cssDir = "src/css";


const jsFiles = readdirSync(jsDir)
    .filter(f => f.endsWith(".ts"))
    .map(f => join(jsDir, f));

const cssFiles = readdirSync(cssDir)
    .filter(f => f.endsWith(".css"))
    .map(f => join(cssDir, f));


await build({
    entryPoints: [...jsFiles, ...cssFiles],
    bundle: true,
    minify: true,
    outdir: "dist",
    entryNames: `[name].${version}`,
    loader: { ".png": "file", ".svg": "file" },
});


let html = readFileSync("src/index.html", "utf8");
html = html
    .replace(/\.js"/g, `.${version}.js"`)
    .replace(/\.css"/g, `.${version}.css"`);
    
writeFileSync("dist/index.html", html);
