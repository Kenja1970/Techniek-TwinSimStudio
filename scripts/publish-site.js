import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const siteRoot = path.resolve(projectRoot, "../..");
const expectedProjectRoot = path.resolve(siteRoot, "tools/techniek-twinsim-studio");

if (projectRoot.toLowerCase() !== expectedProjectRoot.toLowerCase()) {
  console.log("Standalone build complete; public site publishing skipped.");
  process.exit(0);
}

const distPath = path.resolve(projectRoot, "dist");
const publicToolsRoot = path.resolve(siteRoot, "tools");
const publishPath = path.resolve(publicToolsRoot, "twinsim-studio");
const safePrefix = `${publicToolsRoot}${path.sep}`.toLowerCase();

if (!publishPath.toLowerCase().startsWith(safePrefix)) {
  throw new Error(`Unsafe publish target: ${publishPath}`);
}
if (!existsSync(distPath)) {
  throw new Error(`Build output was not found: ${distPath}`);
}

rmSync(publishPath, { recursive: true, force: true });
cpSync(distPath, publishPath, { recursive: true });

for (const relativePath of ["index.html", "logo-mark.svg"]) {
  const filePath = path.join(publishPath, relativePath);
  if (existsSync(filePath)) {
    writeFileSync(filePath, readFileSync(filePath, "utf8").replace(/\r\n/g, "\n"));
  }
}

console.log(`Published TwinSim static files to ${publishPath}`);
