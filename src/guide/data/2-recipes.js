import { RECIPES, isGenerator, isFluid as isFluidItem, itemName } from "satisfactory-blueprint-viewer/plan";

// The recipes come from the data of the game in the library. This file only gives them the shape and the names that the guide uses.
// The guide has shorter names for three items.
const SHORT = { Screw: "Screws", "Reinforced Iron Plate": "Reinforced Plate", "Encased Industrial Beam": "Encased Beam" },
  short = (n) => SHORT[n] ?? n,
  // The order of the inputs sets the lanes. For these two recipes, the guide needs a different order than the game: these inputs come first.
  FIRST = { "Radio Control Unit": ["Computer"], Supercomputer: ["Computer", "Plastic"] };
// The name in the guide of a recipe of the game. An alternate loses the word in front of it.
const recipeName = (name) => {
  const n = name.replace(/^Alternate: /, "");
  return n === name ? short(n) : n.replace(/Screw$/, "Screws").replace(/ingot$/, "Ingot");
};
// For each recipe: [the inputs, the output, the item that it makes, the second product as [item, rate] if there is one, the key in the library]. All rates are for one machine at 100%, for each minute.
const RC = {};
for (const [id, r] of Object.entries(RECIPES)) {
  // What miners and pumps bring up and what generators burn are not recipes here.
  if (!r.in.length || isGenerator(r.machine)) continue;
  const name = recipeName(r.name),
    [made, by] = r.out.map(([item, n]) => [short(itemName(item)), (n * 60) / r.time]),
    inputs = r.in.map(([item, n]) => [short(itemName(item)), (n * 60) / r.time]),
    first = (FIRST[name] ?? []).map((k) => inputs.find(([item]) => item === k));
  RC[name] = [Object.fromEntries([...first, ...inputs]), made[1], made[0], by, id];
}
// The class of an item in the library, from its name in the guide.
const CLASSES = Object.fromEntries(Object.values(RECIPES).flatMap((r) => [...r.in, ...r.out].map(([item]) => [short(itemName(item)), item]))),
  itemClass = (n) => CLASSES[n];
// Fluids go in pipes. All other items go on belts.
const FLUIDS = new Set(
    Object.values(RECIPES)
      .flatMap((r) => [...r.in, ...r.out])
      .filter(([item]) => isFluidItem(item))
      .map(([item]) => short(itemName(item))),
  ),
  isFluid = (n) => FLUIDS.has(n);
const makes = (r) => RC[r][2],
  recipeClass = (r) => RC[r][4],
  recipeOf = (id) => recipeName(RECIPES[id].name);

export { RC, isFluid, itemClass, makes, recipeClass, recipeOf };
