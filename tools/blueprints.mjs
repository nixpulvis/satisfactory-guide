// Writes the factory blueprints of the guide as files for the game:
//
//   node tools/blueprints.mjs <folder> [names or parts of names]
//
//   node tools/blueprints.mjs out "Iron Plate" Refinery
//
// Without names it writes all of them, in the folders of the guide. The checks in checks/check.mjs also make each one.
import fs from "node:fs";
import path from "node:path";
import { writeBlueprint } from "satisfactory-blueprint-viewer/blueprint";
import { SIZES } from "../src/guide/data/1-blueprints.js";
import { ITEMS, sized, slots } from "../src/guide/data/3-items.js";
import { ALTS } from "../src/guide/data/35-alternates.js";
import { saveAs } from "../src/guide/data/93-folders.js";
import { toBlueprint } from "./to-blueprint.mjs";

const [folder, ...words] = process.argv.slice(2);
if (!folder) {
  console.error("Say in which folder the files go: node tools/blueprints.mjs <folder> [names]");
  process.exit(1);
}

const all = [...ITEMS, ...ALTS].flatMap((it) => (SIZES[it.c] ? Array.from({ length: slots(it) }, (_, i) => sized(it, i + 1)) : [it])),
  wanted = all.filter((it) => !words.length || words.some((w) => saveAs(it).name.toLowerCase().includes(w.toLowerCase())));
for (const it of wanted) {
  const blueprint = toBlueprint(it),
    { sbp, sbpcfg } = writeBlueprint(blueprint),
    file = path.join(folder, saveAs(it).folder.replaceAll(" / ", "/"), blueprint.name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + ".sbp", sbp);
  fs.writeFileSync(file + ".sbpcfg", sbpcfg);
}
console.log(`${wanted.length} blueprints in ${folder}`);
