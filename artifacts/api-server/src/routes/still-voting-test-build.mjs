import { resolve } from "node:path";
import { build } from "esbuild";
await build({
 entryPoints:["src/routes/still-voting-api.review.test.ts"],
 bundle:true,platform:"node",format:"cjs",outfile:"dist/still-voting-api.review.test.cjs",
 external:["pg-native"],
 plugins:[{name:"still-voting-test-storage",setup(ctx){ctx.onResolve({filter:/^\.\.\/lib\/studio-object-storage$/},()=>({path:resolve("src/routes/still-voting-test-storage.ts")}));}}],
});
