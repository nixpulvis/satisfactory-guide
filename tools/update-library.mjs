// Moves the site to a commit of satisfactory-blueprint-viewer: the newest one on master, or the one in the first argument.
//
//   npm run update-library
//   npm run update-library -- 575221acb699cf690d6a12a411314f9bcc9843e3
//
// package.json has the full hash of the commit. Thus the site builds with exactly the version that was tested with it.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, ".."),
  NAME = "satisfactory-blueprint-viewer",
  REPO = `https://github.com/nixpulvis/${NAME}.git`;
const run = (...args) => execFileSync("npm", args, { cwd: ROOT, stdio: "inherit" });
const commit = process.argv[2] ?? execFileSync("git", ["ls-remote", REPO, "refs/heads/master"], { encoding: "utf8" }).split(/\s/)[0];
if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error(`"${commit}" is not the full hash of a commit`);
run("install", `git+${REPO}#${commit}`);
// npm writes the address in a short form, and in package-lock.json as ssh. With https, no computer needs a key.
for (const f of ["package.json", "package-lock.json"]) {
  const file = path.join(ROOT, f),
    text = fs.readFileSync(file, "utf8");
  fs.writeFileSync(file, text.replaceAll(`github:nixpulvis/${NAME}#`, `git+${REPO}#`).replaceAll(`git+ssh://git@github.com/nixpulvis/${NAME}.git#`, `git+${REPO}#`));
}
console.log(`The site uses the library at ${commit.slice(0, 7)}. Now run npm test.`);
