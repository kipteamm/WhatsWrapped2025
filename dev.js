import { readdirSync } from "fs";
import { join } from "path";
import * as esbuild from "esbuild";


const tsDir = "src/ts";
const cssDir = "src/css";


const tsFiles = readdirSync(tsDir)
    .filter(f => f.endsWith(".ts"))
    .map(f => join(tsDir, f));

const cssFiles = readdirSync(cssDir)
    .filter(f => f.endsWith(".css"))
    .map(f => join(cssDir, f));

const ctx = await esbuild.context({
    entryPoints: [...tsFiles, ...cssFiles],
    bundle: true,
    sourcemap: true,
    outdir: "dist",
});

await ctx.watch();

const { host, port } = await ctx.serve({
    servedir: "dist",
    port: 5511
});


console.log(`⚡ Server running at http://127.0.0.1:${port}`);
