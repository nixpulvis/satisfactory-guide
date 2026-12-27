// Gets the 3D library from a clone of satisfactory-blueprint-viewer, and installs it here.
//
//   npm run library -- ../satisfactory-blueprint-viewer
//
// The package goes in vendor/ and into git. Thus a web host can build this site without access to the private repository of the library.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, ".."),
  VENDOR = path.join(ROOT, "vendor"),
  from = path.resolve(process.argv[2] ?? path.join(ROOT, "../satisfactory-blueprint-viewer"));
const run = (cwd, ...args) => execFileSync("npm", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
if (!fs.existsSync(path.join(from, "package.json"))) throw new Error(`There is no library in ${from}`);
if (!fs.existsSync(path.join(from, "node_modules"))) run(from, "ci");
const { name, version } = JSON.parse(fs.readFileSync(path.join(from, "package.json"), "utf8")),
  file = `${name}-${version}.tgz`;
run(from, "pack", "--pack-destination", VENDOR);
for (const f of fs.readdirSync(VENDOR)) if (f.startsWith(name) && f !== file) fs.rmSync(path.join(VENDOR, f));
// npm keeps the old package if the version is the same. Thus remove it first.
run(ROOT, "uninstall", name);
run(ROOT, "install", `./vendor/${file}`);
console.log(`${name} ${version} is installed. Now run npm test.`);
