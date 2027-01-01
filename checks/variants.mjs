// The models come from the files in blueprints/factory, with the recipes of each item (tools/variant.mjs). As long as nobody fixed the file of a
// layout in the game, it must give the same blueprint for each item as the layout does.
import { itemFrom } from "../tools/factory.mjs";
import { readLog } from "../tools/game-files.mjs";
import { layoutName } from "../src/guide/data/93-folders.js";
import { factoryItems, toBlueprint } from "../tools/to-blueprint.mjs";

/** What is where, and how much is joined to it. */
const content = ({ buildings }) =>
  buildings
    .filter((b) => b.type !== "PowerLine")
    .map((b) => [b.type, ...b.position.map((v) => Math.round(v * 100)), b.recipe?.key ?? b.recipe, b.clock?.toFixed(4), b.ends?.filter((e) => e.to).length ?? 0].join(" "))
    .sort()
    .join("\n");
const { fixed } = readLog(),
  items = factoryItems().filter((it) => !fixed.includes(layoutName(it.c)));
let bad = 0;
for (const it of items) if (content(itemFrom(it)) !== content(toBlueprint(it))) (bad++, console.log("NOT THE SAME", it.c, it.n));
console.log(`${items.length - bad} of ${items.length} items from the file of their layout, problems ${bad}`);
process.exit(bad ? 1 : 0);
