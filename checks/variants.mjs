// A blueprint that somebody fixed in the game updates the others with the same layout (tools/variant.mjs). Here the file of one item of each
// layout must give the same blueprint for each other item as the layout does.
import { readBlueprint, writeBlueprint } from "satisfactory-blueprint-viewer/blueprint";
import { factoryItems, toBlueprint } from "../tools/to-blueprint.mjs";
import { variant } from "../tools/variant.mjs";

const read = (sbp) => readBlueprint("x", sbp.buffer),
  /** What is where, and how much is joined to it. */
  content = ({ buildings }) =>
    buildings
      .filter((b) => b.type !== "PowerLine")
      .map((b) => [b.type, ...b.position.map((v) => Math.round(v * 100)), b.recipeClass, b.clock?.toFixed(4), b.ends?.filter((e) => e.to).length ?? 0].join(" "))
      .sort()
      .join("\n"),
  layouts = Map.groupBy(factoryItems(), (it) => it.c);
let same = 0,
  bad = 0;
for (const items of layouts.values()) {
  // The one with the most belts and pipes has all that the others need.
  const files = items.map((it) => ({ it, ...writeBlueprint(toBlueprint(it)) })),
    from = files.reduce((a, b) => (b.sbp.length > a.sbp.length ? b : a));
  for (const { it, sbp } of files)
    try {
      if (content(read(variant(from.sbp.buffer, from.it, it).sbp)) === content(read(sbp))) same++;
      else (bad++, console.log("NOT THE SAME", from.it.n, "to", it.n));
    } catch (e) {
      // Not every recipe of a layout uses the same connectors.
      if (!/it has nothing at/.test(e.message)) (bad++, console.log("NO VARIANT", from.it.n, "to", it.n, e.message));
    }
}
console.log(`${same} of ${factoryItems().length} blueprints from another one, problems ${bad}`);
process.exit(bad || same < 250 ? 1 : 0);
