import { cp, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";

const standalone = ".next/standalone";
if (!existsSync(standalone)) {
  throw new Error("Next.js standalone output is missing. Run next build first.");
}

await mkdir(`${standalone}/.next`, { recursive: true });
if (existsSync(".next/static")) {
  await cp(".next/static", `${standalone}/.next/static`, { recursive: true, force: true });
}
if (existsSync("public")) {
  await cp("public", `${standalone}/public`, { recursive: true, force: true });
}
console.log("cPanel standalone bundle prepared.");
