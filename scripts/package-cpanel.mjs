import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const source = ".next/standalone";
const target = "cpanel-deploy";
if (!existsSync(`${source}/server.js`)) {
  throw new Error("Standalone server.js is missing. Run npm run build first.");
}

await rm(target, { recursive: true, force: true });
await mkdir(`${target}/.next`, { recursive: true });
await cp(source, `${target}/.next/standalone`, { recursive: true });
await cp("app.js", `${target}/app.js`);
await mkdir(`${target}/tmp`, { recursive: true });
await writeFile(`${target}/tmp/restart.txt`, "");
await writeFile(`${target}/package.json`, JSON.stringify({
  name: "siyabah-shop-cpanel",
  version: "1.0.0",
  private: true,
  engines: { node: ">=22.23.0" },
  scripts: { start: "node app.js" }
}, null, 2) + "\n");
console.log("cPanel deployment bundle prepared in cpanel-deploy/.");
