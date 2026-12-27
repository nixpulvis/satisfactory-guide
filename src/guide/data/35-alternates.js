import { RC, makes } from "./2-recipes.js";
import { BLUEPRINTS } from "./1-blueprints.js";
import { ITEMS } from "./3-items.js";

// Alternate recipes. They are not in ITEMS, because the standard designs and the Inputs table do not use them.
// The key is the blueprint that makes it. All its machines use the same recipe, at 100%.
// [name, what you need first]. What it takes and makes is in RC.
// What you need first is the tier, and then the research in the MAM. 0 is no tier.
// Recipes that need a packager, a converter or a particle accelerator are not here, because there is no blueprint for those machines.
const ALT = {
  smelt: [["Pure Aluminum Ingot", [7]]],
  found: [
    ["Basic Iron Ingot", [3]],
    ["Coke Steel Ingot", [5]],
    ["Compacted Steel Ingot", [3, "sulfur"]],
    ["Copper Alloy Ingot", [3]],
    ["Fused Quartz Crystal", [3, "quartz"]],
    ["Iron Alloy Ingot", [3]],
    ["Molded Beam", [3]],
    ["Molded Steel Pipe", [3]],
    ["Solid Steel Ingot", [3]],
    ["Steel Cast Plate", [3]],
    ["Tempered Caterium Ingot", [5]],
    ["Tempered Copper Ingot", [5]],
  ],
  one: [
    ["Aluminum Beam", [7]],
    ["Aluminum Rod", [7]],
    ["Biocoal", [3]],
    ["Cast Screws", [0]],
    ["Caterium Wire", [0, "caterium"]],
    ["Charcoal", [3]],
    ["Iron Pipe", [3]],
    ["Iron Wire", [0]],
    ["Steel Canister", [5]],
    ["Steel Rod", [3]],
    ["Steel Screws", [3]],
  ],
  parts: [
    ["Adhered Iron Plate", [5]],
    ["Alclad Casing", [7]],
    ["Automated Miner", [3]],
    ["Bolted Frame", [2]],
    ["Bolted Iron Plate", [2]],
    ["Caterium Circuit Board", [5, "caterium"]],
    ["Cheap Silica", [0, "quartz"]],
    ["Coated Iron Canister", [5]],
    ["Coated Iron Plate", [5]],
    ["Copper Rotor", [2]],
    ["Crystal Computer", [6, "quartz"]],
    ["Electric Motor", [8]],
    ["Electrode Circuit Board", [5]],
    ["Electromagnetic Connection Rod", [8, "caterium"]],
    ["Encased Industrial Pipe", [4]],
    ["Fine Black Powder", [0, "sulfur"]],
    ["Fine Concrete", [0, "quartz"]],
    ["Fused Quickwire", [0, "caterium"]],
    ["Fused Wire", [0, "caterium"]],
    ["Heat Exchanger", [8]],
    ["Insulated Cable", [5]],
    ["OC Supercomputer", [8]],
    ["Plastic AI Limiter", [5, "caterium"]],
    ["Plutonium Fuel Unit", [8]],
    ["Quickwire Cable", [5, "caterium"]],
    ["Quickwire Stator", [4, "caterium"]],
    ["Rubber Concrete", [5]],
    ["Silicon Circuit Board", [5, "quartz"]],
    ["Steel Rotor", [3]],
    ["Steeled Frame", [3]],
    ["Stitched Iron Plate", [2]],
  ],
  oil: [
    ["Heavy Oil Residue", [5]],
    ["Polymer Resin", [5]],
  ],
  mixed: [
    ["Coated Cable", [5]],
    ["Electrode Aluminum Scrap", [7]],
    ["Leached Caterium Ingot", [7]],
    ["Leached Copper Ingot", [7]],
    ["Leached Iron Ingot", [7]],
    ["Polyester Fabric", [5, "mycelia"]],
    ["Pure Caterium Ingot", [5, "caterium"]],
    ["Pure Copper Ingot", [5]],
    ["Pure Iron Ingot", [5]],
    ["Pure Quartz Crystal", [5, "quartz"]],
    ["Quartz Purification", [7]],
    ["Recycled Plastic", [5]],
    ["Recycled Rubber", [5]],
    ["Sloppy Alumina", [7]],
    ["Steamed Copper Sheet", [3]],
    ["Turbo Heavy Fuel", [5, "sulfur"]],
    ["Wet Concrete", [3]],
  ],
  maker: [
    ["Automated Speed Wiring", [4, "caterium"]],
    ["Caterium Computer", [6, "caterium"]],
    ["Classic Battery", [7]],
    ["Flexible Framework", [5]],
    ["Heavy Encased Frame", [6]],
    ["Heavy Flexible Frame", [6]],
    ["Infused Uranium Cell", [8, "caterium", "quartz", "sulfur"]],
    ["Insulated Crystal Oscillator", [5, "caterium", "quartz"]],
    ["Plastic Smart Plating", [5]],
    ["Radio Connection Unit", [8, "caterium"]],
    ["Radio Control System", [7]],
    ["Rigor Motor", [4, "quartz"]],
    ["Silicon High-Speed Connector", [5, "caterium", "quartz"]],
    ["Super-State Computer", [8]],
    ["Turbo Electric Motor", [8]],
    ["Uranium Fuel Unit", [8, "quartz"]],
  ],
  blend: [
    ["Cooling Device", [8]],
    ["Diluted Fuel", [7]],
    ["Distilled Silica", [7]],
    ["Fertile Uranium", [8]],
    ["Heat-Fused Frame", [8]],
    ["Instant Scrap", [7]],
    ["Nitro Rocket Fuel", [7, "sulfur"]],
    ["Turbo Blend Fuel", [7]],
  ],
};
// The item that a blueprint makes. Its name can be different, such as Residual Plastic, which makes plastic.
const product = (it) => makes(Object.values(it.s).at(-1)[0]);
const ALTS = Object.entries(ALT).flatMap(([c, list]) =>
  list.map(([n, [tier, ...mam]]) => {
    const [, out, of, by] = RC[n],
      ids = BLUEPRINTS[c].m.filter((m) => m.id).map((m) => m.id),
      need = [tier && "Tier " + tier, mam.length && mam.join(" and ") + " research"].filter(Boolean).join(" and ");
    return {
      id: n.toLowerCase().replaceAll(" ", "-"),
      n,
      of,
      alt: 1,
      ph: tier > 8 ? 5 : tier > 6 ? 4 : tier > 4 ? 3 : tier > 2 || mam.length ? 2 : 1,
      u: "Hard drive" + (need ? ", after " + need : ""),
      c,
      s: Object.fromEntries(ids.map((i) => [i, [n, out]])),
      o: ids.length * out,
      by: by && [by[0], by[1] * ids.length],
    };
  }),
);
const itemOf = (id) => ITEMS.find((i) => i.id === id) || ALTS.find((i) => i.id === id);

export { product, ALTS, itemOf };
